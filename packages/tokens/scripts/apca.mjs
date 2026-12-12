// Independent implementation of APCA-W3 0.1.9 (SAPC 0.0.98G-4g).
// Formula/constants: https://github.com/Myndex/apca-w3/blob/master/src/apca-w3.js
// Informational web-content contrast prediction; not a WCAG 3 conformance gate.
export const APCA_VERSION = 'APCA-W3 0.1.9 / SAPC 0.0.98G-4g';

// Inputs are sRGB channels in [0, 1], including already composited tints.
export function apca(text, background) {
  const luminance = (rgb) =>
    rgb.reduce((sum, channel, i) => sum + channel ** 2.4 * [0.2126729, 0.7151522, 0.072175][i], 0);
  const clamp = (y) => (y >= 0.022 ? y : y + (0.022 - y) ** 1.414);
  const txt = clamp(luminance(text));
  const bg = clamp(luminance(background));
  if (Math.abs(bg - txt) < 0.0005) return 0;
  if (bg > txt) {
    const contrast = (bg ** 0.56 - txt ** 0.57) * 1.14;
    return contrast < 0.1 ? 0 : (contrast - 0.027) * 100;
  }
  const contrast = (bg ** 0.65 - txt ** 0.62) * 1.14;
  return contrast > -0.1 ? 0 : (contrast + 0.027) * 100;
}
