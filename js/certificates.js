// Orden y enlaces de los certificados de assets/certificados/certificados.json.
globalThis.sortCertificates = (list) => [...list].sort((a, b) => b.date.localeCompare(a.date));

// Miniatura y enlace de un certificado; sin driveId no hay PDF que ver.
globalThis.certificateLinks = ({ driveId, thumbnail }) => ({
  thumb: thumbnail ? `assets/certificados/${encodeURIComponent(thumbnail)}` : null,
  view: driveId ? `https://drive.google.com/file/d/${encodeURIComponent(driveId)}/view` : null,
});

// Cantidad y horas por tipo (category), de más a menos horas; `share` es el % de horas del tipo con más horas.
// Los certificados sin horas (p. ej. una ruta) cuentan en la cantidad, pero no suman horas.
globalThis.summarizeCertificates = (list) => {
  const byCategory = new Map();
  for (const { category = 'Otros', hours } of list) {
    const group = byCategory.get(category) ?? { category, count: 0, hours: 0 };
    group.count += 1;
    group.hours += hours ?? 0;
    byCategory.set(category, group);
  }
  const groups = [...byCategory.values()].sort((a, b) => b.hours - a.hours || b.count - a.count);
  const max = Math.max(1, ...groups.map((group) => group.hours));
  return {
    count: list.length,
    hours: groups.reduce((sum, group) => sum + group.hours, 0),
    groups: groups.map((group) => ({ ...group, share: Math.round((group.hours / max) * 100) })),
  };
};

globalThis.certificateCount = (n) => `${n} certificado${n === 1 ? '' : 's'}`;
