import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import '../js/experience.js';

const jobs = [{ start: '2025-09', company: 'B' }, { start: '2018-03', company: 'A' }, { start: '2023-06', company: 'B' }];

test('años completos desde el inicio más antiguo', () => {
  assert.equal(globalThis.computeStats(jobs, new Date(2026, 1, 15)).years, 7); // feb 2026: 7 años y 11 meses
  assert.equal(globalThis.computeStats(jobs, new Date(2026, 2, 1)).years, 8); // mar 2026: 8 años
});

test('cuenta empresas distintas y nunca devuelve años negativos', () => {
  assert.equal(globalThis.computeStats(jobs).companies, 2);
  assert.equal(globalThis.computeStats(jobs, new Date(2010, 0, 1)).years, 0);
});

test('experience.json se interpreta sin error', async () => {
  const { items } = JSON.parse(await readFile(new URL('../data/experience.json', import.meta.url), 'utf8'));
  assert.ok(globalThis.computeStats(items).years >= 8);
});
