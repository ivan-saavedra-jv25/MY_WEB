// Años de experiencia y cantidad de empresas, calculados desde data/experience.json.
// Compartido por main.js (navegador), scripts/prerender.mjs (CI) y las pruebas.
const parseJobMonth = (value) => {
  const [year, month] = value.split('-').map(Number);
  return { year, month };
};

// años = meses completos desde el inicio más antiguo hasta `now`, en años enteros.
globalThis.computeStats = (jobs, now = new Date()) => {
  const first = jobs.map((job) => parseJobMonth(job.start))
    .reduce((min, s) => (s.year * 12 + s.month < min.year * 12 + min.month ? s : min));
  const months = (now.getFullYear() - first.year) * 12 + (now.getMonth() + 1 - first.month);
  return {
    years: Math.max(0, Math.floor(months / 12)),
    companies: new Set(jobs.map((job) => job.company)).size,
  };
};
