import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { apca } from '../scripts/apca.mjs';
import { composite, hslToRgb } from '../scripts/contrast-colors.mjs';
import { contrastRows, finding, thresholdFor } from '../scripts/contrast-report.mjs';

test('APCA matches APCA-W3 0.1.9 reference values and preserves polarity', () => {
  assert.ok(Math.abs(apca([0, 0, 0], [1, 1, 1]) - 106.0407) < 0.5);
  assert.ok(Math.abs(apca([1, 1, 1], [0, 0, 0]) + 107.8847) < 0.5);
  // Reference APCAcontrast(sRGBtoY([0,0,0]), sRGBtoY([229.5,229.5,229.5])).
  const tint = composite(hslToRgb('0 0% 0%'), hslToRgb('0 0% 100%'), 0.1);
  assert.ok(Math.abs(apca([0, 0, 0], tint) - 90.9886) < 0.5);
  assert.equal(apca(tint, tint), 0);
});

test('report covers each text pairing and all three chip tints on every surface', () => {
  const rows = contrastRows();
  assert.equal(rows.length, 3 * (4 * 3 + 4 * 3 * 3));
  assert.equal(new Set(rows.map(({ theme, alias, surface }) => `${theme} ${alias} ${surface}`)).size, rows.length);
  const row = rows.find(
    ({ theme, alias, surface }) =>
      theme === '.dark' && alias === '--primary-chip-text' && surface === '--primary/10% over --card',
  );
  assert.ok(row);
  assert.ok(Number.isFinite(row.ratio) && Number.isFinite(row.lc));
  assert.ok(rows.some(({ warning }) => warning.startsWith('WARNING')));
  assert.equal(finding(-55, 60), 'WARNING: |Lc| < 60');
  assert.equal(finding(-70, 75), 'WARNING: |Lc| < 75');
  assert.equal(finding(-75, 75), 'OK');
  assert.equal(thresholdFor('--primary-chip-text'), 75);
  assert.equal(thresholdFor('--primary-text'), 75);
  assert.equal(thresholdFor('--success-text'), 60);
});

test('command exits successfully with warnings and writes the printed table', () => {
  const result = spawnSync(process.execPath, ['scripts/contrast-report.mjs'], {
    cwd: new URL('../', import.meta.url),
    encoding: 'utf8',
  });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /APCA-W3 0.1.9/);
  assert.match(result.stdout, /WARNING/);
  assert.match(result.stdout, /WCAG ratio \| Lc/);
  assert.equal(
    result.stdout.trim(),
    fs.readFileSync(new URL('../reports/contrast.md', import.meta.url), 'utf8').trim(),
  );
});
