// Genera sitemap.xml: la página, su última modificación real y las imágenes de certificados.
// lastmod sale del último commit que tocó el contenido (Google lo ignora si no es fiable),
// por eso el workflow descarga el historial completo (fetch-depth: 0).
// Uso: node scripts/sitemap.mjs   (el workflow lo ejecuta antes de publicar)
import { execFileSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import '../js/certificates.js';

const root = new URL('../', import.meta.url);
const CONTENT = ['index.html', 'data', 'assets/certificados'];
const xml = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));

const html = await readFile(new URL('index.html', root), 'utf8');
const site = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
if (!site) throw new Error('index.html no tiene <link rel="canonical">');

const certs = JSON.parse(await readFile(new URL('assets/certificados/certificados.json', root), 'utf8'));
const images = globalThis.sortCertificates(certs)
  .map((cert) => globalThis.certificateLinks(cert).thumb)
  .filter(Boolean)
  .map((path) => new URL(path, site).href);

const lastmod = execFileSync('git', ['log', '-1', '--format=%cI', '--', ...CONTENT], { cwd: fileURLToPath(root), encoding: 'utf8' }).trim();
if (!lastmod) throw new Error('No hay commits del contenido para calcular lastmod');

await writeFile(new URL('sitemap.xml', root), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <url>
    <loc>${xml(site)}</loc>
    <lastmod>${xml(lastmod)}</lastmod>
${images.map((url) => `    <image:image>\n      <image:loc>${xml(url)}</image:loc>\n    </image:image>`).join('\n')}
  </url>
</urlset>
`);
console.log(`Sitemap listo (${images.length} imágenes, lastmod ${lastmod}).`);
