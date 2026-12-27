// The company profile: A4, flowing from section to section, starting a new page only when it must.
import { Doc, has, filled, fitRow, pngShape } from './engine.js';
import { ring, opening, curved } from './arch.js';
import { docWords } from './words.js';
import { palette } from '../colour.js';

const W = 595.28, H = 841.89, M = 48, COL = 190, CW = W - M - COL, FOOT = H - 56;

export function profile(data, measure) {
  const d = new Doc({ width: W, height: H, measure });
  const t = docWords;
  const c = palette(data.look.colour);
  const head = data.look.heading === 'serif' ? 'serif' : 'bold';
  const loud = head === 'serif' ? 1.18 : 1; // the serif is drawn smaller, so it is set larger
  let y = 0;

  // The covers stand on the chosen ground, the pages between them on white.
  const g = palette(data.look.colour, data.look.ground);
  const archway = (picture, spring) => {
    const cx = W / 2, inner = 168, outer = 250;
    // The door first: the corners of a cut-out picture are the page's colour, and the stones cover them.
    const door = { x: cx - inner + 5, y: spring - inner + 5, w: (inner - 5) * 2, h: H - spring + inner - 5 };
    if (picture) d.picture({ src: picture, ...door, clip: opening(door), back: g.page });
    else d.shape(opening(door), g.low);
    for (const s of ring({ cx, cy: spring, inner, outer, count: 9, gap: 5, tall: 16 })) d.shape(s.points, s.key ? g.block : g.high);
    for (let y = spring + 5; y < H; y += 113) for (const x of [cx - outer, cx + inner]) d.rect({ x, y, w: outer - inner, h: Math.min(108, H - y), fill: g.high });
  };

  /* cover */
  d.page('business', g.page);
  const name = data.name.trim() || '—';
  if (data.logo) {
    const shape = Math.min(pngShape(data.logo), 170 / 40);
    d.rect({ x: M, y: 40, w: 40 * shape + 20, h: 58, fill: '#ffffff' });
    d.picture({ src: data.logo, x: M + 10, y: 49, w: 40 * shape, h: 40, fit: 'contain' });
  }
  d.text(t.profile, { x: W - M - 200, y: 44, w: 200, size: 12, lead: 16, align: 'right', color: g.soft });
  const top = data.logo ? 122 : 84;
  const title = d.fit(name, { font: head, w: W - M * 2, h: data.logo ? 120 : 150, sizes: [72, 64, 56, 48, 42, 36, 30, 26, 22].map((s) => s * loud), ratio: 1 });
  const under = top + d.text(name, { ...title, x: M, y: top, color: g.ink }) + 14;
  d.text(data.tagline, { ...d.fit(data.tagline || ' ', { font: 'sans', w: 420, h: 60, sizes: [18, 16, 14], ratio: 1.36 }), x: M, y: under, color: g.soft });
  archway(data.cover, 590);

  const start = (section) => {
    d.page(section);
    d.text(name, { x: M, y: H - 40, w: 400, size: 8.5, lead: 12, color: c.soft });
    d.text(String(d.pages.length), { x: W - M - 40, y: H - 40, w: 40, size: 8.5, lead: 12, align: 'right', color: c.soft });
    y = M + 8;
  };
  // Makes room for a block. The section heading always travels with the first block under it.
  let heading = null, section = 'business', fresh = true;
  const room = (h) => {
    const extra = heading && !fresh ? 40 : 0;
    if (d.pages.length === 1 || y + extra + h > FOOT) { start(section); fresh = true; }
    if (heading) {
      if (!fresh) { y += 26; d.rect({ x: M, y, w: W - M * 2, h: 0.75, fill: c.hair }); y += 22; }
      const h2 = d.fit(heading, { font: head, w: COL - M - 26, h: 90, sizes: [21, 19, 17, 15, 13].map((s) => s * loud), ratio: 1.12 });
      d.text(heading, { ...h2, x: M, y: y - 3, color: c.strong });
      heading = null;
    }
    fresh = false;
  };
  const open = (key, title) => { section = key; heading = title; };
  const body = { size: 10.5, lead: 16, color: c.ink };
  const para = (value, o = {}) => {
    for (const p of String(value).split(/\n+/).filter((s) => s.trim())) {
      const style = { ...body, w: CW, ...o };
      room(d.height_(p, style));
      y += d.text(p, { ...style, x: COL, y }) + 9;
    }
  };
  const table = (rows, widths, header) => {
    const draw = (row, bold) => {
      const styles = row.map((v, i) => ({ size: bold ? 9 : 10, lead: 15, w: widths[i] - 12, color: bold || (i === 0 && !header) ? c.soft : c.ink }));
      const h = Math.max(...row.map((v, i) => d.height_(v, styles[i])), 15) + 13;
      room(h);
      let x = COL;
      row.forEach((v, i) => { d.text(v, { ...styles[i], x, y: y + 5 }); x += widths[i]; });
      y += h;
      d.rect({ x: COL, y: y - 1, w: CW, h: 0.5, fill: c.hair });
    };
    if (header) draw(header, true);
    rows.forEach((r) => draw(r));
    y += 8;
  };

  /* about */
  const facts = [[t.regname, data.regname], [t.regno, data.regno], [t.founded, data.founded], [t.area, data.area]].filter(([, v]) => has(v));
  if (has(data.about) || facts.length) {
    open('business', t.about);
    if (has(data.about)) para(data.about, { size: 14, lead: 21, color: c.ink });
    if (facts.length) { y += 6; table(facts, [120, CW - 120]); }
  }
  if (has(data.vision)) { open('official', t.vision); para(data.vision, { size: 14, lead: 21 }); }
  if (has(data.mission)) { open('official', t.mission); para(data.mission, { size: 14, lead: 21 }); }

  /* named items: services and strengths */
  const items = (rows) => rows.forEach((r) => {
    const top = { font: 'bold', size: 12, lead: 17, w: CW, color: c.ink };
    const h = d.height_(r.name, top) + d.height_(r.detail, { ...body, w: CW }) + 3;
    room(h);
    y += d.text(r.name, { ...top, x: COL, y });
    y += d.text(r.detail, { ...body, x: COL, y: y + 1, w: CW, color: c.soft }) + 14;
  });
  const services = filled(data.services);
  if (services.length) { open('offer', t.services); items(services); }

  const numbers = filled(data.numbers), strengths = filled(data.strengths);
  if (numbers.length || strengths.length) open('why', t.why);
  const across = numbers.length === 3 ? 3 : 2;
  const figure = numbers.length && fitRow(d, numbers.map((n) => n.value), { font: head, w: (CW - 20 * (across - 1)) / across, h: 48, sizes: [40, 34, 28, 24, 20, 16, 13, 10].map((s) => s * loud), ratio: 1.1 });
  for (let i = 0; i < numbers.length; i += across) {
    const pair = numbers.slice(i, i + across);
    const w = figure.w;
    const label = { size: 10, lead: 14, w, color: c.soft };
    const h = 50 + Math.max(...pair.map((n) => d.height_(n.label, label)));
    room(h);
    pair.forEach((n, k) => {
      const x = COL + k * (w + 20);
      d.text(n.value, { ...figure, x, y, color: c.strong });
      d.text(n.label, { ...label, x, y: y + 48 });
    });
    y += h + 16;
  }
  if (strengths.length) items(strengths);

  /* work */
  const projects = filled(data.projects);
  if (projects.length) {
    open('work', t.work);
    for (const p of projects) {
      const top = { font: 'bold', size: 12, lead: 17, w: CW, color: c.ink };
      const meta = [p.client, p.year].filter((v) => v.trim()).join(', ');
      const small = { size: 9.5, lead: 15, w: CW, color: c.soft };
      const photo = p.photo ? 196 : 0;
      room(photo + d.height_(p.name, top) + d.height_(meta, small) + d.height_(p.detail, { ...body, w: CW }));
      if (photo) { { const box = { x: COL, y, w: CW, h: photo - 14 }; d.picture({ src: p.photo, ...box, clip: curved({ ...box, rise: 24 }), back: c.page }); } y += photo; }
      y += d.text(p.name, { ...top, x: COL, y });
      y += d.text(meta, { ...small, x: COL, y });
      y += d.text(p.detail, { ...body, x: COL, y: y + 2, w: CW }) + 18;
    }
  }
  const clients = data.clients.split(/\n+/).map((s) => s.trim()).filter(Boolean);
  if (clients.length) {
    open('work', t.clients);
    const w = (CW - 20) / 2;
    for (let i = 0; i < clients.length; i += 2) {
      const pair = clients.slice(i, i + 2);
      const h = Math.max(...pair.map((v) => d.height_(v, { ...body, w })));
      room(h);
      pair.forEach((v, k) => d.text(v, { ...body, x: COL + k * (w + 20), y, w }));
      y += h + 5;
    }
    y += 4;
  }

  /* people */
  const team = filled(data.team);
  if (team.length) {
    open('people', t.team);
    const inset = team.some((p) => p.photo) ? 84 : 0;
    for (const p of team) {
      const w = CW - inset;
      const top = { font: 'bold', size: 12, lead: 17, w, color: c.ink };
      const small = { size: 10, lead: 15, w, color: c.strong };
      const words = d.height_(p.name, top) + d.height_(p.role, small) + d.height_(p.detail, { ...body, w });
      const h = Math.max(words, p.photo ? 82 : 0);
      room(h);
      if (p.photo) { const box = { x: COL, y: y + 2, w: 64, h: 78 }; d.picture({ src: p.photo, ...box, clip: opening(box), back: c.page }); }
      let yy = y;
      yy += d.text(p.name, { ...top, x: COL + inset, y: yy });
      yy += d.text(p.role, { ...small, x: COL + inset, y: yy });
      d.text(p.detail, { ...body, x: COL + inset, y: yy + 1, w, color: c.soft });
      y += h + 18;
    }
  }

  const certs = filled(data.certs);
  if (certs.length) { open('official', t.official); table(certs.map((r) => [r.name, r.number, r.until]), [140, 120, CW - 260], [t.certName, t.certNo, t.certUntil]); }

  /* contact: always the last page, on the company's colour */
  const lines = ['person', 'phone', 'email', 'website', 'address'].filter((k) => has(data[k])).map((k) => [t[k], data[k]]);
  if (lines.length) {
    d.page('contact', g.page);
    d.text(t.contact, { font: head, size: 56 * loud, lead: 58 * loud, x: M, y: 44, w: W - M * 2, color: g.ink });
    const v = { size: 14, lead: 20, w: W - M - COL };
    let yy = 130;
    for (const [label, value] of lines) {
      d.text(label, { x: M, y: yy + 2, w: COL - M - 12, size: 11, lead: 16, color: g.soft });
      yy += d.text(value, { ...v, x: COL, y: yy, color: g.ink }) + 8;
    }
    // Lower than on the cover when the details need the room.
    archway('', Math.max(590, yy + 290));
  }
  return d;
}
