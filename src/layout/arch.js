// The shape both documents share: an arch built of separate stones, with one in the company's colour.
// Everything here returns plain lists of points, so the preview, the PDF and PowerPoint draw it alike.
const at = (cx, cy, r, a) => [cx + r * Math.cos(a), cy - r * Math.sin(a)];
const sweep = (cx, cy, r, from, to) => { const n = Math.max(2, Math.ceil((Math.abs(to - from) * r) / 6)); return Array.from({ length: n + 1 }, (_, i) => at(cx, cy, r, from + ((to - from) * i) / n)); };

// The stones of a half circle, left to right. The middle one of an odd number stands `tall` above the rest.
export function ring({ cx, cy, inner, outer, count, gap = 4, tall = 0 }) {
  return Array.from({ length: count }, (_, i) => {
    const from = Math.PI - (Math.PI * i) / count, to = Math.PI - (Math.PI * (i + 1)) / count;
    const key = count % 2 === 1 && i === (count - 1) / 2;
    const out = outer + (key ? tall : 0);
    const a = (r) => gap / 2 / r;
    return { key, points: [...sweep(cx, cy, out, from - (i ? a(out) : 0), to + (i < count - 1 ? a(out) : 0)), ...sweep(cx, cy, inner, to + (i < count - 1 ? a(inner) : 0), from - (i ? a(inner) : 0))] };
  });
}

// A window: straight sides and a half circle on top.
export const opening = ({ x, y, w, h }) => { const r = w / 2; return [[x, y + h], ...sweep(x + r, y + r, r, Math.PI, 0), [x + w, y + h]]; };

// A picture's frame with a gently curved top.
export function curved({ x, y, w, h, rise }) {
  const r = (w * w) / 4 / (2 * rise) + rise / 2, a = Math.asin(w / 2 / r);
  return [[x, y + h], ...sweep(x + w / 2, y + r, r, Math.PI / 2 + a, Math.PI / 2 - a), [x + w, y + h]];
}

// Columns side by side whose tops together make one wide arc. `top(i)` is where column i is lowest.
export function colonnade({ x, w, y, bottom, rise, count, gap = 8 }) {
  const r = (w * w) / 4 / (2 * rise) + rise / 2, cx = x + w / 2, cy = y + r;
  const top = (px) => cy - Math.sqrt(r * r - (px - cx) ** 2);
  const each = (w - gap * (count - 1)) / count;
  return Array.from({ length: count }, (_, i) => {
    const left = x + i * (each + gap), n = Math.ceil(each / 6);
    return { x: left, w: each, low: Math.max(top(left), top(left + each)), points: [[left, bottom], ...Array.from({ length: n + 1 }, (__, k) => { const px = left + (each * k) / n; return [px, top(px)]; }), [left + each, bottom]] };
  });
}

// Keeps a shape inside the page, so nothing hangs over the edge of a slide in PowerPoint.
export function trim(points, w, h) {
  const cut = (list, inside, cross) => list.flatMap((p, i) => {
    const q = list[(i + 1) % list.length], a = inside(p), b = inside(q);
    return a ? (b ? [p] : [p, cross(p, q)]) : b ? [cross(p, q)] : [];
  });
  const on = (axis, v) => (p, q) => { const k = (v - p[axis]) / (q[axis] - p[axis]); return axis ? [p[0] + (q[0] - p[0]) * k, v] : [v, p[1] + (q[1] - p[1]) * k]; };
  let out = cut(points, (p) => p[0] >= 0, on(0, 0));
  out = cut(out, (p) => p[0] <= w, on(0, w));
  out = cut(out, (p) => p[1] >= 0, on(1, 0));
  return cut(out, (p) => p[1] <= h, on(1, h));
}
