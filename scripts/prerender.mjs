// Prerender estático: escribe en index.html el contenido que main.js pinta desde data/*.json,
// para que buscadores y lectores sin JavaScript reciban el perfil completo en el HTML inicial.
// Idempotente: reemplaza lo que haya entre <!--ssr:NOMBRE--> y <!--/ssr:NOMBRE-->.
// Uso: node scripts/prerender.mjs   (el workflow lo ejecuta antes de publicar)
import { readFile, writeFile } from 'node:fs/promises';
import '../js/certificates.js';
import '../js/experience.js';

const root = new URL('../', import.meta.url);
const read = async (path) => JSON.parse(await readFile(new URL(path, root), 'utf8'));
const readOptional = async (path) => { try { return await read(path); } catch { return null; } };

const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const icon = (id) => `<svg class="icon" aria-hidden="true"><use href="#${esc(id)}"/></svg>`;
const ext = (external) => (external ? ' target="_blank" rel="noopener noreferrer"' : '');
const chips = (items) => `<ul class="chips">${items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`;

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const parseMonth = (v) => { const [year, month] = v.split('-').map(Number); return { year, month }; };
const formatMonth = (v) => { const { year, month } = parseMonth(v); return `${MONTHS[month - 1]}. ${year}`; };

const formatDate = (iso) => new Date(`${iso}T00:00:00Z`)
  .toLocaleDateString('es-CL', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

function certificate(cert) {
  const date = formatDate(cert.date);
  const { thumb, view } = globalThis.certificateLinks(cert);
  const meta = [cert.issuer, date, cert.hours && `${cert.hours} h`].filter(Boolean).join(' · ');
  const img = thumb
    ? `<img src="${esc(thumb)}" alt="${esc(`Certificado ${cert.issuer}: ${cert.title}, ${date}`)}" loading="lazy" width="${cert.width ?? 1000}" height="${cert.height ?? 758}">`
    : '';
  const attrs = `class="cert-thumb${thumb ? '' : ' cert-thumb-fallback'}"`;
  const inner = thumb ? img : `<span>${esc(cert.issuer)}</span>`;
  const frame = view
    ? `<a ${attrs} href="${esc(view)}" target="_blank" rel="noopener" data-viewer="${esc(encodeURIComponent(cert.driveId))}" data-title="${esc(`${cert.title} · ${cert.issuer}`)}" aria-label="${esc(`Ver certificado ${cert.title} (${cert.type})`)}">${inner}</a>`
    : `<div ${attrs}>${inner}</div>`;
  return `<li class="cert">${frame}<h3>${esc(cert.title)}</h3><p>${esc(meta)}</p></li>`;
}

async function buildBlocks() {
  const [about, areas, stack, projects, experience, education, platzi, contact, reposConfig] = await Promise.all(
    ['about', 'areas', 'stack', 'projects', 'experience', 'education', 'platzi', 'contact', 'repos'].map((n) => read(`data/${n}.json`)),
  );
  const certs = await read('assets/certificados/certificados.json');
  const certSummary = globalThis.summarizeCertificates(certs);
  const built = await readOptional('data/repos-list.json');
  const stats = globalThis.computeStats(experience.items);
  const fill = (t) => t.replace(/\{(\w+)\}/g, (m, k) => (k in stats ? stats[k] : m));

  const platziMax = Math.max(1, ...platzi.courses.map((c) => c.hours));

  const blocks = {
    years: String(stats.years),
    companies: String(stats.companies),
    'facts-list': about.facts.map((f) => `<div><dt>${icon(f.icon)} ${esc(f.label)}</dt><dd>${f.href ? `<a href="${esc(f.href)}">${esc(f.value)}</a>` : esc(fill(f.value))}</dd></div>`).join(''),
    'areas-list': areas.items.map((i) => `<li><strong>${esc(i.title)}</strong><span>${esc(i.text)}</span></li>`).join(''),
    'stack-grid': stack.groups.map((g) => `<div><h3>${esc(g.title)}</h3>${chips(g.items)}</div>`).join(''),
    degree: `${icon(education.degree.icon)}<div><strong>${esc(education.degree.title)}</strong><span>${esc(`${education.degree.institution} · ${education.degree.year}`)}</span></div>`,
    'cert-total': esc(`${globalThis.certificateCount(certSummary.count)} · ${certSummary.hours} horas de formación`),
    'cert-summary': certSummary.groups.map((g) => `<li><strong>${esc(g.category)}</strong><span class="cert-hours">${esc(g.hours)} h</span><span class="cert-bar" aria-hidden="true"><i style="width:${g.share}%"></i></span><span class="cert-count">${esc(globalThis.certificateCount(g.count))}</span></li>`).join(''),
    'cert-grid': globalThis.sortCertificates(certs).map(certificate).join(''),
    'platzi-year': esc(platzi.year),
    'platzi-stats': platzi.stats.map((i) => `<li><strong>${esc(i.label)}</strong><span class="cert-hours">${esc(i.value)}</span><span class="cert-count">${esc(i.detail)}</span></li>`).join(''),
    'platzi-courses': platzi.courses.map((c) => `<li><span>${esc(c.title)}</span><span>${esc(c.hours)} h</span><span class="cert-bar" aria-hidden="true"><i style="width:${Math.round((c.hours / platziMax) * 100)}%"></i></span></li>`).join(''),
    'platzi-note': esc(platzi.note),
    'platzi-link': `<a href="${esc(platzi.link.href)}"${ext(true)}>${esc(platzi.link.label)}</a>`,
    'projects-featured': projects.featured.map((p) => `<article class="card glass project"><span class="tag">${esc(p.tag)}</span><div class="thumb" aria-hidden="true">${icon(p.icon)}</div><h3>${esc(p.title)}</h3><p>${esc(p.description)}</p><p class="meta">${esc(p.meta)}</p>${chips(p.tech)}${p.link ? `<a class="more" href="${esc(p.link.href)}">${esc(p.link.label)} ${icon('i-arrow')}</a>` : ''}</article>`).join(''),
    'projects-secondary': projects.secondary.map((p) => `<article class="card glass project"><span class="tag">${esc(p.tag)}</span><h3>${esc(p.title)}</h3><p>${esc(p.description)}</p>${chips(p.tech)}</article>`).join(''),
    'experience-list': experience.items.map((j) => `<li><span class="node" aria-hidden="true">${icon(j.icon)}</span><div><p class="period">${esc(`${formatMonth(j.start)} – ${j.end ? formatMonth(j.end) : 'actual'}`)}</p><h3>${esc(j.role)}</h3><p class="company">${esc(j.company)}</p><ul>${j.highlights.map((h) => `<li>${esc(h)}</li>`).join('')}</ul></div></li>`).join(''),
    'contact-list': contact.items.map((i) => `<li>${icon(i.icon)}<div><span>${esc(i.label)}</span>${i.href ? `<a href="${esc(i.href)}"${ext(i.external)}>${esc(i.value)}</a>` : esc(i.value)}</div></li>`).join(''),
    'social-list': contact.social.map((i) => `<li><a class="icon-btn" href="${esc(i.href)}" aria-label="${esc(i.external ? `${i.label} (se abre en una pestaña nueva)` : i.label)}"${ext(i.external)}>${icon(i.icon)}</a></li>`).join(''),
    'repos-links': reposConfig.users.map((u) => `<a href="https://github.com/${esc(encodeURIComponent(u))}" target="_blank" rel="noopener noreferrer">${esc(u)}</a>`).join(', '),
  };

  const repos = built?.repos ?? [];
  blocks['repos-grid'] = repos.slice(0, reposConfig.pageSize).map((r) => {
    const date = new Date(r.pushed).toLocaleDateString('es-CL', { year: 'numeric', month: 'short' });
    return `<li class="card glass repo"><h3><a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${esc(r.name)}</a></h3><p>${esc(r.description || 'Sin descripción en GitHub.')}</p><p class="repo-meta">${esc(`${r.language || 'Sin lenguaje'} · ${r.owner} · ${date}`)}</p></li>`;
  }).join('');
  blocks['repos-status'] = repos.length
    ? `${repos.length} repositorio${repos.length === 1 ? '' : 's'}.`
    : 'Consulta los repositorios directamente en los perfiles de GitHub enlazados arriba.';
  return blocks;
}

const blocks = await buildBlocks();
const file = new URL('index.html', root);
let html = await readFile(file, 'utf8');
const used = new Set();
html = html.replace(/<!--ssr:([\w-]+)-->[\s\S]*?<!--\/ssr:\1-->/g, (match, name) => {
  if (!(name in blocks)) throw new Error(`Bloque desconocido: ${name}`);
  used.add(name);
  return `<!--ssr:${name}-->${blocks[name]}<!--/ssr:${name}-->`;
});
const missing = Object.keys(blocks).filter((n) => !used.has(n));
if (missing.length) throw new Error(`Faltan marcadores en index.html: ${missing.join(', ')}`);
await writeFile(file, html);
console.log(`Prerender listo (${used.size} bloques, ${blocks.years} años de experiencia).`);
