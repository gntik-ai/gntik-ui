import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { parse, hslToRgb, composite, rgbRatio } from './contrast-colors.mjs';
import { apca, APCA_VERSION } from './apca.mjs';

// Explicit policy, not rendered font-size detection: primary kickers and destructive
// upload errors use 11px text; chip aliases are intended for compact labels.
export function thresholdFor(alias) {
  return alias.endsWith('-chip-text') || ['--primary-text', '--destructive-text'].includes(alias) ? 75 : 60;
}
export function finding(lc, threshold) {
  return Math.abs(lc) < threshold ? `WARNING: |Lc| < ${threshold}` : 'OK';
}
export function contrastRows() {
  const read = (file) => parse(fs.readFileSync(new URL(`../src/${file}.css`, import.meta.url), 'utf8'));
  const brand = read('brand');
  const status = read('status');
  const pairing = read('pairing');
  const rows = [];
  for (const theme of [':root', '.dark', '.high_contrast']) {
    const tokens = { ...brand[':root'], ...brand[theme], ...status[':root'], ...status[theme] };
    for (const [alias, value] of Object.entries(pairing[theme])) {
      if (alias === '--focus-ring' || alias.startsWith('--qr-')) continue;
      const text = hslToRgb(tokens[/^var\((--[\w-]+)\)$/.exec(value)[1]]);
      const chip = alias.endsWith('-chip-text');
      for (const surface of ['--background', '--card', '--popover']) {
        for (const alpha of chip ? [0.1, 0.15, 0.2] : [0]) {
          const base = hslToRgb(tokens[surface]);
          const tone = alias.replace('-chip-text', '');
          const background = chip ? composite(hslToRgb(tokens[tone]), base, alpha) : base;
          const lc = apca(text, background);
          rows.push({
            theme,
            alias,
            surface: chip ? `${tone}/${alpha * 100}% over ${surface}` : surface,
            ratio: rgbRatio(text, background),
            lc,
            warning: finding(lc, thresholdFor(alias)),
          });
        }
      }
    }
  }
  return rows;
}
export function renderReport(rows = contrastRows()) {
  return [
    '# Token contrast report',
    '',
    `${APCA_VERSION}. Signed Lc preserves polarity; warnings compare |Lc|.`,
    'Informational only: WCAG AA tests remain the gate. Frozen colours are unchanged.',
    'Thresholds: Lc 60 for body text; Lc 75 for chip aliases and primary/destructive text used below 12px (primary kickers, upload errors). No rendered size audit is performed.',
    'Use these findings to choose pairings in new components, not as a token-change backlog.',
    '',
    '| Theme | Alias | Surface | WCAG ratio | Lc | Finding |',
    '| --- | --- | --- | --- | --- | --- |',
    ...rows.map(
      (row) =>
        `| ${row.theme} | ${row.alias} | ${row.surface} | ${row.ratio.toFixed(2)}:1 | ${row.lc.toFixed(2)} | ${row.warning} |`,
    ),
    '',
  ].join('\n');
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const report = renderReport();
  const destination = new URL('../reports/contrast.md', import.meta.url);
  fs.mkdirSync(new URL('.', destination), { recursive: true });
  fs.writeFileSync(destination, report);
  console.log(report);
}
