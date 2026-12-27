// The pitch deck: 16:9, one idea to a slide, in the order an investor or a grant panel expects.
// A slide appears only when there is something to put on it. The arch in the corner gains a stone
// with every slide, and stands complete on the last one.
import { Doc, has, filled, fitRow, pngShape } from './engine.js';
import { ring, opening, curved, colonnade } from './arch.js';
import { docWords } from './words.js';
import { palette, mix } from '../colour.js';

const W = 960, H = 540, M = 48, CW = W - M * 2, GAP = 20, FOOT = H - M;

export const initials = (name) => { const w = name.trim().split(/\s+/).filter(Boolean); return (w.length > 1 ? w[0][0] + w[w.length - 1][0] : (w[0] || '').slice(0, 1)).toUpperCase(); };
export const money = (value) => {
  const m = String(value).replace(/,/g, '').match(/(\d+(?:\.\d+)?)\s*(k|thousand|m|mil|million)?\b/i);
  return m ? Number(m[1]) * (!m[2] ? 1 : /^(k|t)/i.test(m[2]) ? 1e3 : 1e6) : 0;
};

export function deck(data, measure) {
  const d = new Doc({ width: W, height: H, measure });
  const t = docWords;
  const c = palette(data.look.colour, data.look.ground);
  const head = data.look.heading === 'serif' ? 'serif' : 'bold';
  const loud = head === 'serif' ? 1.15 : 1;
  const sizes = (...list) => list.map((s) => s * loud);
  const name = data.name.trim() || '—';

  // `shows` names the answers on a slide, so the form and the preview can find each other.
  const slide = (section, shows, { onColour = false, label = '' } = {}) => {
    const page = d.page(section, onColour ? c.block : c.page);
    page.shows = shows;
    page.onColour = onColour;
    d.text(label, { x: M, y: 36, w: 600, size: 16, lead: 22, font: 'bold', color: onColour ? c.onSoft : c.strong });
  };
  // Slides that list things carry their heading at full size instead of a small label.
  const titled = (section, shows, title) => {
    slide(section, shows);
    d.text(title, { font: head, size: 44 * loud, lead: 48 * loud, x: M, y: 32, w: 740, color: c.ink });
  };

  // The large arch of the first and last slides, with a picture or the colour in its opening.
  const archway = (picture) => {
    const cx = 680, cy = 312, inner = 164, outer = 246;
    // The door first: the corners of a cut-out picture are the page's colour, and the stones cover them.
    const door = { x: cx - inner + 5, y: cy - inner + 5, w: (inner - 5) * 2, h: H - cy + inner - 5 };
    if (picture) d.picture({ src: picture, ...door, clip: opening(door), back: c.page });
    else d.shape(opening(door), c.low);
    for (const s of ring({ cx, cy, inner, outer, count: 9, gap: 5, tall: 16 })) d.shape(s.points, s.key ? c.block : c.high);
    for (const [y, h] of [[cy + 5, 108], [cy + 118, H - cy - 118]]) for (const x of [cx - outer, cx + inner]) d.rect({ x, y, w: outer - inner, h, fill: c.high });
  };
  const LEFT = 366;

  /* cover */
  d.page('business', c.page);
  archway(data.cover);
  if (data.logo) {
    // A white plate the shape of the logo, because a logo may be any colour.
    const shape = Math.min(pngShape(data.logo), 170 / 44);
    d.rect({ x: M, y: 40, w: 44 * shape + 20, h: 64, fill: '#ffffff' });
    d.picture({ src: data.logo, x: M + 10, y: 50, w: 44 * shape, h: 44, fit: 'contain' });
  }
  const tag = d.fit(data.tagline || ' ', { size: 20, w: LEFT - 20, h: 90, sizes: [21, 19, 17, 15], ratio: 1.36 });
  const tagH = d.height_(data.tagline, tag);
  const title = d.fit(name, { font: head, w: LEFT, h: 270, sizes: sizes(76, 68, 60, 52, 44, 38, 32, 27, 23, 19), ratio: 1 });
  const base = FOOT - (tagH ? tagH + 18 : 0);
  d.text(name, { ...title, x: M, y: base - d.height_(name, title), color: c.ink });
  d.text(data.tagline, { ...tag, x: M, y: FOOT - tagH, color: c.soft });

  /* one sentence, said large, with the evidence for it */
  const large = (value, o) => d.fit(value, { font: head, sizes: sizes(66, 58, 52, 46, 40, 35, 30, 26, 22), ratio: 1.03, ...o });
  const small = (value, o) => d.fit(value, { font: 'sans', sizes: [21, 19, 17, 15, 13, 12], ratio: 1.42, ...o });
  // The sentence across the slide, the evidence low on the right under a line.
  const across = (line, detail) => {
    if (has(line)) d.text(line, { ...large(line, { w: 770, h: 250 }), x: M, y: 84, color: c.ink });
    if (!has(detail)) return;
    const s = small(detail, { w: 412, h: 134 }), y = FOOT - d.height_(detail, s);
    d.rect({ x: M, y: y - 22, w: CW, h: 1, fill: c.hair });
    d.text(detail, { ...s, x: W / 2, y, color: c.soft });
  };
  // On the colour, beside an arch in a deeper shade of it.
  const loudly = (line, detail) => {
    for (const s of ring({ cx: 764, cy: 446, inner: 116, outer: 196, count: 7, gap: 5, tall: 12 })) d.shape(s.points, s.key ? c.onBlock : c.tone);
    for (const x of [764 - 196, 764 + 116]) d.rect({ x, y: 451, w: 80, h: H - 451, fill: c.tone });
    const s = has(detail) && small(detail, { w: 440, h: 120 });
    const h = s ? d.height_(detail, s) : 0;
    if (has(line)) d.text(line, { ...large(line, { w: 490, h: FOOT - 84 - (h ? h + 28 : 0) }), x: M, y: 84, color: c.onBlock });
    if (s) d.text(detail, { ...s, x: M, y: FOOT - h, color: c.onSoft });
  };
  // The sentence on the left, the evidence large on a panel of its own.
  const beside = (line, detail) => {
    if (!has(line, '') || !has(detail)) return across(line, detail);
    d.rect({ x: 568, y: 0, w: W - 568, h: H, fill: c.low });
    d.text(line, { ...large(line, { w: 480, h: FOOT - 84 }), x: M, y: 84, color: c.ink });
    const s = small(detail, { w: W - 568 - 80, h: 330, sizes: [25, 23, 21, 19, 17, 15, 13] });
    d.text(detail, { ...s, x: 608, y: FOOT - d.height_(detail, s), color: c.ink });
  };
  const statement = (key, draw, onColour) => {
    if (!has(data[key], data[`${key}Detail`])) return;
    slide('pitch', [key, `${key}Detail`], { label: t[key], onColour });
    draw(data[key], data[`${key}Detail`]);
  };

  // A title and a sentence under it. They wait until the whole slide is placed, so that every pair
  // uses the same size: the largest at which the fullest one still fits.
  let waiting = [];
  const styles = (size, p) => {
    const less = Math.max(size * 0.78, 9.5);
    return [{ font: 'bold', size, lead: size * 1.2, w: p.w, color: p.ink || c.ink }, { size: less, lead: less * 1.42, w: p.w, color: p.soft || c.soft }];
  };
  const pair = (top, under, box) => waiting.push({ top, under, ...box });
  const drawPairs = () => {
    const size = [22, 20, 18, 16, 14, 12, 10].find((s) => waiting.every((p) => { const [a, b] = styles(s, p); return d.height_(p.top, a) + 6 + d.height_(p.under, b) <= p.h; })) || 10;
    for (const p of waiting) {
      const [a, b] = styles(size, p);
      const used = d.text(p.top, { ...a, x: p.x, y: p.y });
      d.text(p.under, { ...b, x: p.x, y: p.y + used + 6 });
    }
    waiting = [];
  };
  const columns = (n, most = CW) => { const w = Math.min(most, (CW - GAP * (n - 1)) / n); return Array.from({ length: n }, (_, i) => ({ x: M + i * (w + GAP), w })); };

  statement('problem', across);
  statement('solution', loudly, true);

  /* services: columns whose tops make one arch */
  const services = filled(data.services);
  if (services.length) {
    titled('offer', ['services'], t.services);
    const pad = services.length > 4 ? 12 : 18;
    colonnade({ x: M, w: CW, y: 128, bottom: H, rise: 84, count: services.length }).forEach((col, i) => {
      d.shape(col.points, c.low);
      d.text(String(i + 1), { font: head, size: 30 * loud, lead: 34 * loud, x: col.x + pad, y: col.low + 14, w: col.w - pad * 2, color: c.strong });
      pair(services[i].name, services[i].detail, { x: col.x + pad, y: 306, w: Math.min(col.w - pad * 2, 380), h: H - 24 - 306 });
    });
    drawPairs();
  }

  /* numbers: one to a window, the first on the colour */
  const numbers = filled(data.numbers);
  if (numbers.length) {
    titled('why', ['numbers'], t.numbers);
    const cols = columns(numbers.length, 340);
    const top = numbers.length > 3 ? 150 : 124;
    const big = fitRow(d, numbers.map((n) => n.value), { font: head, w: cols[0].w * 0.8, h: 80, sizes: sizes(84, 72, 62, 54, 46, 38, 30, 24, 19, 15), ratio: 1 });
    numbers.forEach((n, i) => {
      const { x, w } = cols[i], r = w / 2;
      d.shape(opening({ x, y: top, w, h: H - top }), i ? c.low : c.block);
      const y = top + r + 24;
      d.text(n.value, { ...big, x, w, align: 'center', y, color: i ? c.ink : c.onBlock });
      const label = small(n.label || ' ', { w: w * 0.74, h: FOOT - y - big.lead - 8, sizes: [18, 16, 14, 12] });
      d.text(n.label, { ...label, x: x + w * 0.13, align: 'center', y: y + big.lead + 8, color: i ? c.soft : c.onSoft });
    });
  }

  statement('market', across);
  statement('model', beside);

  /* work */
  const projects = filled(data.projects);
  const about = (p) => [[p.client, p.year].filter((v) => v.trim()).join(', '), p.detail].filter((v) => v.trim()).join('\n');
  for (let i = 0; i < projects.length; i += 3) {
    const some = projects.slice(i, i + 3);
    titled('work', ['projects'], t.work);
    if (some.length === 1 && some[0].photo) {
      const box = { x: M, y: 112, w: 520, h: FOOT - 112 };
      d.picture({ src: some[0].photo, ...box, clip: curved({ ...box, rise: 40 }), back: c.page });
      pair(some[0].name, about(some[0]), { x: M + 552, y: 160, w: CW - 552, h: FOOT - 160 });
    } else {
      const photos = some.some((p) => p.photo);
      columns(some.length, some.length === 1 ? 600 : CW).forEach(({ x, w }, k) => {
        const p = some[k], top = photos ? 352 : 224;
        if (p.photo) { const box = { x, y: 108, w, h: 226 }; d.picture({ src: p.photo, ...box, clip: curved({ ...box, rise: 26 }), back: c.page }); }
        else d.rect({ x, y: top - 18, w, h: 2, fill: c.strong });
        pair(p.name, about(p), { x, y: top, w: w - 8, h: H - 28 - top });
      });
    }
    drawPairs();
  }

  /* people, each in a window of their own */
  const team = filled(data.team);
  const most = team.length > 4 ? 3 : 4;
  for (let i = 0; i < team.length; i += most) {
    const group = team.slice(i, i + most);
    titled('people', ['team'], t.team);
    columns(Math.max(group.length, 3)).slice(0, group.length).forEach(({ x, w }, k) => {
      const p = group[k], box = { x, y: 112, w: 150, h: 196 };
      if (p.photo) d.picture({ src: p.photo, ...box, clip: opening(box), back: c.page });
      else {
        d.shape(opening(box), c.low);
        d.text(initials(p.name), { font: head, size: 48 * loud, lead: 52 * loud, x, y: 192, w: 150, align: 'center', color: c.strong });
      }
      pair(p.name, [p.role, p.detail].filter((v) => v.trim()).join('\n'), { x, y: 326, w: w - 8, h: H - 26 - 326 });
    });
    drawPairs();
  }

  /* what's next: steps that rise in the order they happen */
  const steps = filled(data.steps);
  if (!steps.length) statement('plan', across);
  else {
    slide('pitch', ['plan', 'planDetail', 'steps'], { label: t.plan });
    const wide = has(data.planDetail) ? 500 : 770;
    if (has(data.plan)) d.text(data.plan, { ...large(data.plan, { w: wide, h: 156, sizes: sizes(52, 46, 40, 35, 30, 26, 22) }), x: M, y: 76, color: c.ink });
    if (has(data.planDetail)) d.text(data.planDetail, { ...small(data.planDetail, { w: 312, h: 160, sizes: [18, 16, 14, 12, 10] }), x: 600, y: 82, color: c.soft });
    columns(steps.length, 420).forEach(({ x, w }, i) => {
      const last = i === steps.length - 1, y = 372 - (steps.length > 1 ? (i * 108) / (steps.length - 1) : 0);
      d.rect({ x, y, w, h: H - y, fill: last ? c.block : i % 2 ? c.high : c.low });
      pair(steps[i].when, steps[i].what, { x: x + 18, y: y + 18, w: w - 36, h: H - 388 - 16, ink: last ? c.onBlock : c.ink, soft: last ? c.onSoft : i % 2 && data.look.ground === 'dark' ? c.ink : c.soft });
    });
    drawPairs();
  }

  /* the ask, and how it is shared out */
  const uses = filled(data.uses);
  if (has(data.ask, data.askDetail) || uses.length) {
    slide('pitch', ['ask', 'askDetail', 'uses'], { label: t.ask, onColour: true });
    let y = 78;
    if (has(data.ask)) y += d.text(data.ask, { ...large(data.ask, { w: CW - 20, h: 170, sizes: sizes(136, 116, 98, 84, 70, 58, 48, 40, 32) }), x: M, y, color: c.onBlock }) + 14;
    if (!uses.length) {
      if (has(data.askDetail)) { const s = small(data.askDetail, { w: 500, h: FOOT - y, sizes: [23, 21, 19, 17, 15, 13] }); d.text(data.askDetail, { ...s, x: M, y: FOOT - d.height_(data.askDetail, s), color: c.onBlock }); }
    } else {
      d.text(data.askDetail, { ...small(data.askDetail || ' ', { w: 640, h: 340 - y, sizes: [22, 20, 18, 16, 14, 12, 10] }), x: M, y, color: c.onSoft });
      const shares = uses.map((u) => money(u.amount)), total = shares.reduce((a, b) => a + b, 0);
      const shade = (i) => mix(c.block, c.onBlock, [1, 0.62, 0.38, 0.22][i]);
      if (uses.length > 1 && shares.every(Boolean)) {
        // Each stone is as wide as its share, with a floor so that a small one can still be seen.
        const room = CW - 5 * (uses.length - 1), floor = 12, spare = room - floor * uses.length;
        let x = M;
        shares.forEach((v, i) => { const w = floor + (spare * v) / total; d.rect({ x, y: 360, w, h: 34, fill: shade(i) }); x += w + 5; });
      } else d.rect({ x: M, y: 392, w: CW, h: 2, fill: c.toneHigh });
      columns(uses.length, 420).forEach(({ x, w }, i) => {
        d.rect({ x, y: 416, w: 10, h: 10, fill: shade(i) });
        pair(uses[i].amount, uses[i].name, { x: x + 20, y: 409, w: w - 24, h: H - 24 - 409, ink: c.onBlock, soft: c.onSoft });
      });
      drawPairs();
    }
  }

  const lines = ['person', 'phone', 'email', 'website'].filter((k) => has(data[k])).map((k) => data[k]);
  if (lines.length) {
    slide('contact', ['person', 'phone', 'email', 'website'], { label: t.contact });
    archway('');
    d.text(name, { ...large(name, { w: LEFT, h: 210, sizes: sizes(60, 52, 46, 40, 34, 28, 24, 20) }), x: M, y: 84, color: c.ink });
    const row = lines.map((v) => small(v, { w: LEFT, h: 60, sizes: [21, 19, 17, 15] })).reduce((a, b) => (b.size < a.size ? b : a));
    let y = FOOT - lines.reduce((s, v) => s + d.height_(v, row) + 4, -4);
    for (const v of lines) y += d.text(v, { ...row, x: M, y, color: c.ink }) + 4;
  }

  /* the small arch that counts the slides */
  const rest = d.pages.slice(1);
  rest.forEach((page, i) => {
    d.current = page;
    if (page.section === 'contact') return;
    const cx = W - M - 23, cy = 57, [laid, open] = page.onColour ? [c.onBlock, c.toneHigh] : [c.strong, page.items.some((it) => it.kind === 'rect' && it.x === 568) ? c.hair : c.high];
    if (rest.length > 1) ring({ cx, cy, inner: 14.5, outer: 23, count: rest.length, gap: rest.length > 1 ? 1.4 : 0 }).forEach((s, k) => d.shape(s.points, k <= i ? laid : open));
    d.text(String(i + 2), { x: cx - 14, y: cy - 11, w: 28, size: 11, lead: 14, align: 'center', font: 'bold', color: page.onColour ? c.onBlock : c.ink });
  });
  return d;
}
