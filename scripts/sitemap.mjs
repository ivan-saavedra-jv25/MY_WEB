// Genera sitemap.xml: las páginas de data/pages.json, su última modificación real y las imágenes de certificados.
// lastmod sale del último commit que tocó el contenido (Google lo ignora si no es fiable),
// por eso el workflow descarga el historial completo (fetch-depth: 0).
// Uso: node scripts/sitemap.mjs   (el workflow lo ejecuta antes de publicar)
import { execFileSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import '../js/certificates.js';

const root = new URL('../', import.meta.url);
const xml = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));

const { site, pages } = JSON.parse(await readFile(new URL('data/pages.json', root), 'utf8'));
const certs = JSON.parse(await readFile(new URL('assets/certificados/certificados.json', root), 'utf8'));
const images = globalThis.sortCertificates(certs)
  .map((cert) => globalThis.certificateLinks(cert).thumb)
  .filter(Boolean)
  .map((path) => new URL(path, site).href);

const lastmod = ({ file, sources }) => execFileSync(
  'git', ['log', '-1', '--format=%cI', '--', `templates/${file}`, ...sources],
  { cwd: fileURLToPath(root), encoding: 'utf8' },
).trim();

const entries = pages.map((page) => {
  const date = lastmod(page);
  if (!date) throw new Error(`No hay commits del contenido de ${page.file} para calcular lastmod`);
  const pageImages = page.file === 'formacion.html' ? images : [];
  return [
    '  <url>',
    `    <loc>${xml(page.file === 'index.html' ? site : new URL(page.file, site).href)}</loc>`,
    `    <lastmod>${xml(date)}</lastmod>`,
    ...pageImages.map((url) => `    <image:image>\n      <image:loc>${xml(url)}</image:loc>\n    </image:image>`),
    '  </url>',
  ].join('\n');
});

await writeFile(new URL('sitemap.xml', root), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${entries.join('\n')}
</urlset>
`);
console.log(`Sitemap listo (${entries.length} páginas, ${images.length} imágenes).`);
