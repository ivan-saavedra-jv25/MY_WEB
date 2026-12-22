import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const read = (path) => readFile(new URL(path, root), 'utf8');
const { site, pages } = JSON.parse(await read('data/pages.json'));
const html = Object.fromEntries(await Promise.all(pages.map(async ({ file }) => [file, await read(file)])));
const url = (file) => (file === 'index.html' ? site : new URL(file, site).href);

test('cada página tiene un h1, canonical propio y su enlace activo en el menú', () => {
  for (const { file } of pages) {
    assert.equal(html[file].match(/<h1[ >]/g)?.length, 1, `h1 en ${file}`);
    assert.ok(html[file].includes(`<link rel="canonical" href="${url(file)}">`), `canonical en ${file}`);
    assert.ok(html[file].includes(`<a href="${file}" class="active" aria-current="page">`), `menú en ${file}`);
    assert.doesNotMatch(html[file], /\{\{\w+\}\}/, `valores sin reemplazar en ${file}`);
    assert.doesNotThrow(() => JSON.parse(html[file].match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]), `JSON-LD en ${file}`);
  }
});

test('title y description son únicos', () => {
  for (const key of ['title', 'description']) assert.equal(new Set(pages.map((p) => p[key])).size, pages.length, key);
});

test('no hay ids repetidos ni enlaces internos rotos', async () => {
  for (const { file } of pages) {
    const ids = [...html[file].matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), [], `ids repetidos en ${file}`);
    for (const [, href] of html[file].matchAll(/(?:href|src)="([^"]+)"/g)) {
      if (/^(https?:|mailto:|tel:)/.test(href) || href === '#') continue;
      const [path, hash] = href.split('#');
      if (path) await assert.doesNotReject(access(new URL(path, root)), `${file}: ${href}`);
      if (hash) assert.ok((html[path || file] ?? '').includes(`id="${hash}"`), `${file}: ${href}`);
    }
  }
});

test('el sitemap incluye todas las páginas', async () => {
  const sitemap = await read('sitemap.xml');
  for (const { file } of pages) assert.ok(sitemap.includes(`<loc>${url(file)}</loc>`), file);
});
