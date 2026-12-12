export function parse(text) {
  const out = {};
  const re = /(:root|\.dark|\.high_contrast)\s*\{([^}]*)\}/g;
  let m;
  while ((m = re.exec(text))) {
    const vars = (out[m[1]] = {});
    for (const decl of m[2].replace(/\/\*[\s\S]*?\*\//g, '').split(';')) {
      const i = decl.indexOf(':');
      if (i < 0) continue;
      const key = decl.slice(0, i).trim();
      if (key.startsWith('--')) vars[key] = decl.slice(i + 1).trim();
    }
  }
  return out;
}

export function hslToRgb(ch) {
  const [h, s, l] = ch.split(/\s+/).map((v) => parseFloat(v));
  const S = s / 100,
    L = l / 100,
    a = S * Math.min(L, 1 - L);
  const f = (n) => {
    const k = (n + h / 30) % 12;
    return L - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  return [f(0), f(8), f(4)];
}
export const lum = ([r, g, b]) => {
  const lin = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
};
export const rgbRatio = (x, y) => {
  const [p, q] = [lum(x), lum(y)].sort((m, n) => n - m);
  return (p + 0.05) / (q + 0.05);
};

export const luminance = (channels) => lum(hslToRgb(channels));
export const ratio = (a, b) => rgbRatio(hslToRgb(a), hslToRgb(b));
export const composite = (foreground, background, alpha) =>
  background.map((channel, i) => channel * (1 - alpha) + foreground[i] * alpha);
