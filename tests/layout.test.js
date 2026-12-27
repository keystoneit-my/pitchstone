import test from 'node:test';
import assert from 'node:assert/strict';
import { sections, blank, normalise, isEmpty } from '../src/schema.js';
import { ui } from '../src/words.js';
import { sample } from '../src/sample.js';
import { profile } from '../src/layout/profile.js';
import { deck, money } from '../src/layout/deck.js';
import { contrast, palette } from '../src/colour.js';

// Close to the real fonts, erring wide.
const measure = (s, font, size) => [...String(s)].reduce((w, c) => w + (/[ilj.,'’ ]/.test(c) ? 0.3 : /[mwMW@]/.test(c) ? 0.9 : /[A-Z0-9]/.test(c) ? 0.68 : 0.56), 0) * size * (font === 'serif' ? 0.85 : 1);

const words = 'building kitchens that last twenty years for every home ';
const PNG = 'data:image/png;base64,iVBORw0KGgo=';
const fill = (f) => (f.type === 'image' ? PNG : f.key === 'clients' ? 'Example Electronics Sdn. Bhd.\n'.repeat(20) : words.repeat(20)).slice(0, f.type === 'image' ? undefined : f.max);
function full(change = (f, v) => v) {
  const d = blank();
  for (const s of sections) for (const f of s.fields) {
    d[f.key] = f.type === 'list' ? Array.from({ length: f.most }, () => Object.fromEntries(f.fields.map((g) => [g.key, change(g, fill(g))]))) : change(f, fill(f));
  }
  return d;
}

function check(doc, label) {
  doc.pages.forEach((page, n) => {
    const at = `${label}, page ${n + 1} (${page.section})`;
    for (const it of page.items) {
      assert.ok(Number.isFinite(it.x + it.y + it.w + it.h), `${at}: a box has no place`);
      assert.ok(it.x >= -0.01 && it.y >= -0.01 && it.x + it.w <= doc.width + 0.01 && it.y + it.h <= doc.height + 0.01, `${at}: "${(it.value || it.kind).slice(0, 40)}" runs off the page (${it.y + it.h} of ${doc.height})`);
    }
    const texts = page.items.filter((it) => it.kind === 'text').map((it) => ({ ...it, right: it.x + Math.max(...it.lines.map((l) => measure(l, it.font, it.size))) }));
    texts.forEach((a, i) => texts.slice(i + 1).forEach((b) => {
      const apart = a.right <= b.x + 1 || b.right <= a.x + 1 || a.y + a.h <= b.y + 1 || b.y + b.h <= a.y + 1 || a.align === 'right' || b.align === 'right';
      assert.ok(apart, `${at}: "${a.value.slice(0, 30)}" overlaps "${b.value.slice(0, 30)}"`);
    }));
  });
}

const cases = {
  'longest answers': full(),
  'longest answers, no pictures': full((f, v) => (f.type === 'image' ? '' : v)),
  'one unbroken word': full((f, v) => (f.type === 'image' ? '' : 'W'.repeat(f.max))),
  'name only': { ...blank(), name: 'Example' },
  nothing: blank(),
  'the example': normalise(sample),
};
for (const [label, data] of Object.entries(cases)) {
  for (const [heading, ground] of [['sans', 'dark'], ['serif', 'dark'], ['sans', 'light']]) {
    test(`everything stays on the page: ${label}, ${heading}, ${ground}`, () => {
      const d = { ...data, look: { ...data.look, heading, ground } };
      check(profile(d, measure), 'profile');
      check(deck(d, measure), 'deck');
    });
  }
}

test('empty answers add no pages', () => {
  assert.equal(profile({ ...blank(), name: 'Example' }, measure).pages.length, 1);
  assert.equal(deck({ ...blank(), name: 'Example' }, measure).pages.length, 1);
});

test('there is a label for every question', () => {
  const keys = sections.flatMap((s) => s.fields.flatMap((f) => [f.key, ...(f.fields || []).map((g) => `${f.key}.${g.key}`)]));
  for (const k of keys) assert.ok(ui.fields[k]?.[0], k);
});

test('every typed question has a faded example that fits it', () => {
  const typed = sections.flatMap((s) => s.fields.flatMap((f) => (f.fields ? f.fields.map((g) => [`${f.key}.${g.key}`, g]) : [[f.key, f]]))).filter(([, f]) => f.type !== 'image');
  for (const [k, f] of typed) assert.ok(ui.examples[k] && ui.examples[k].length <= f.max, k);
  assert.equal(Object.keys(ui.examples).length, typed.length);
});

test('the example fits the form’s own limits', () => {
  const clean = normalise(sample);
  for (const [k, v] of Object.entries(sample)) assert.deepEqual(clean[k], v, k);
});

test('work saved by an older version, with a language choice in it, still opens', () => {
  const d = normalise({ ...sample, look: { ...sample.look, lang: 'ms', ground: undefined } });
  assert.deepEqual(d, normalise(sample));
  assert.ok(profile(d, measure).pages.flatMap((p) => p.items).some((it) => it.value === 'About us'));
});

test('a saved copy can’t bring in anything but words and pictures', () => {
  const d = normalise({ name: { a: 1 }, logo: 'https://example.com/x.png', cover: 'data:image/svg+xml;base64,AAAA', services: 'no', team: [null, { name: 'A', extra: 1 }], look: { colour: 'red;}', heading: 'x' }, other: 1 });
  assert.equal(d.name, '');
  assert.equal(d.logo, '');
  assert.equal(d.cover, '');
  assert.deepEqual(d.services, []);
  assert.deepEqual(d.team[1], { name: 'A', role: '', detail: '', photo: '' });
  assert.equal(d.look.colour, blank().look.colour);
  assert.equal('other' in d, false);
});

test('text is readable on any colour, on dark, light and white pages', () => {
  for (const colour of ['#ffffff', '#000000', '#ffff00', '#e8b321', '#808080', '#767676', '#ff0000', '#00ff88', '#1f3fbf', '#26262b', '#131210', '#fbfaf6']) {
    for (const ground of ['dark', 'light', 'paper']) {
      const p = palette(colour, ground), at = `${colour} on ${ground}`;
      assert.ok(contrast(p.onBlock, p.block) >= 4.5, `${at}: title on the colour`);
      assert.ok(contrast(p.onSoft, p.block) >= 4.4, `${at}: small text on the colour`);
      assert.ok(contrast(p.strong, p.page) >= 4.5, `${at}: the colour as words`);
      assert.ok(contrast(p.block, p.page) >= 1.4, `${at}: the colour can be told from the page`);
      for (const under of [p.page, p.low]) assert.ok(contrast(p.soft, under) >= 4.5, `${at}: quiet text`);
    }
  }
});

test('amounts are read the way people write them', () => {
  for (const [typed, value] of [['RM95,000', 95000], ['RM 35k', 35000], ['1.2 million', 1200000], ['RM2.5M', 2500000], ['20000', 20000], ['to be agreed', 0], ['', 0]]) assert.equal(money(typed), value, typed);
});

test('the money bar fills the slide, and is left out when an amount is missing', () => {
  const bars = (uses) => deck({ ...blank(), name: 'A', ask: 'RM1', uses }, measure).pages.at(-1).items.filter((it) => it.kind === 'rect' && it.h === 34);
  const all = bars([{ amount: 'RM90', name: 'a' }, { amount: 'RM10', name: 'b' }]);
  assert.ok(Math.abs(all[1].x + all[1].w - 912) < 0.01 && all[0].w > all[1].w * 5);
  assert.equal(bars([{ amount: 'RM90', name: 'a' }, { amount: 'soon', name: 'b' }]).length, 0);
});

test('the example shows only until something is typed', () => {
  assert.ok(isEmpty(blank()));
  assert.ok(isEmpty(normalise({ team: [{}] })));
  assert.ok(!isEmpty({ ...blank(), name: 'A' }));
});
