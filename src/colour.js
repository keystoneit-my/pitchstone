// The user picks one colour. These keep text readable on it and with it, whatever they pick.
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const hex = (parts) => `#${parts.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
const light = (h) => {
  const [r, g, b] = rgb(h).map((v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
export const mix = (a, b, amount) => { const [x, y] = [rgb(a), rgb(b)]; return hex(x.map((v, i) => v + (y[i] - v) * amount)); };

export const INK = '#171614';
// The dark ones are whole hundredths, because a PDF rounds to those and would tint the others.
const GROUNDS = {
  dark: { page: '#141412', low: '#262421', high: '#3b3830', ink: '#f7f5ef', soft: '#aeaa9f', hair: '#3b3833' },
  light: { page: '#fbfaf6', low: '#f0ece1', high: '#e2dccd', ink: INK, soft: '#5d5a54', hair: '#d9d4c6' },
  paper: { page: '#ffffff', low: '#f5f2ea', high: '#e8e3d6', ink: INK, soft: '#5d5a54', hair: '#ddd8cb' },
};
export function palette(colour, ground = 'paper') {
  const g = GROUNDS[ground];
  const on = contrast(colour, '#ffffff') >= contrast(colour, INK) ? '#ffffff' : INK;
  // The colour as words on this ground, and as a block that can be told from it.
  let strong = colour;
  while (contrast(strong, g.page) < 4.5) strong = mix(strong, g.ink, 0.12);
  const block = contrast(colour, g.page) < 1.5 ? mix(colour, g.ink, 0.28) : colour;
  const onBlock = contrast(block, '#ffffff') >= contrast(block, INK) ? '#ffffff' : INK;
  // Quieter text on the colour, but never below a readable contrast.
  let onSoft = mix(onBlock, block, 0.2);
  while (contrast(onSoft, block) < 4.5 && onSoft !== onBlock) { const next = mix(onSoft, onBlock, 0.3); if (next === onSoft) break; onSoft = next; }
  return { ...g, colour, on, strong, block, onBlock, onSoft, tone: mix(block, onBlock, 0.12), toneHigh: mix(block, onBlock, 0.24) };
}
