// Puts the tool inside an element: the form on one side, the documents on the other.
import './ui.css';
import { sections, suggestions, blank, blankItem, normalise, isEmpty } from './schema.js';
import { ui as t } from './words.js';
import { sample } from './sample.js';
import { samplePictures } from './sample-pictures.js';
import { loadFonts, printable, UNPRINTABLE } from './fonts.js';
import { profile } from './layout/profile.js';
import { deck } from './layout/deck.js';
import { pageSvg } from './render/svg.js';
import { readDraft, saveDraft, clearDraft, readImage } from './store.js';

const layouts = { profile, deck };
const COLOURS = ['#1d4a3a', '#1f3fbf', '#8c2f1b', '#e8b321', '#5b2a5e', '#26262b'];
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let mounts = 0;

export async function mount(root) {
  const uid = `pm${++mounts}`;
  let data = blank();
  let view = 'deck', at = 0, doc = null, example = normalise(sample), isSample = false, before = null, measure, timer, armed;
  const $ = (s) => root.querySelector(s);
  const get = (path) => path.split('.').reduce((o, k) => o?.[k], data);
  const set = (path, value) => { const keys = path.split('.'); const last = keys.pop(); keys.reduce((o, k) => o[k], data)[last] = value; };

  /* ---------- the form ---------- */
  const id = (path) => `${uid}-${path.replace(/\./g, '-')}`;
  function field(f, path, wordKey) {
    const [label, hint] = t.fields[wordKey];
    if (f.type === 'list') return listField(f, label, hint);
    const value = get(path), key = id(path);
    const note = hint ? `<p class="pm-hint" id="${key}-h">${esc(hint)}</p>` : '';
    const by = hint ? ` aria-describedby="${key}-h"` : '';
    if (f.type === 'image') return `<div class="pm-field"><span class="pm-label" id="${key}-l">${esc(label)}</span>${note}
      <div class="pm-image">${value ? `<img src="${esc(value)}" alt="">` : ''}
        <label class="pm-btn"><input type="file" accept="image/*" id="${key}" data-image="${path}"${f.keepShape ? ' data-shape' : ''} aria-labelledby="${key}-l">${esc(value ? t.change : t.choose)}</label>
        ${value ? `<button type="button" class="pm-quiet" data-unimage="${path}">${esc(t.remove)}</button>` : ''}</div><p class="pm-problem" role="alert"></p></div>`;
    const attrs = `id="${key}" data-path="${path}" maxlength="${f.max}" placeholder="${esc(t.examples[wordKey])}"${by}`;
    const input = f.type === 'long'
      ? `<textarea ${attrs} rows="${f.max > 400 ? 6 : 3}">${esc(value)}</textarea>`
      : `<input type="text" autocomplete="off" ${attrs} value="${esc(value)}"${f.inputmode ? ` inputmode="${f.inputmode}"` : ''}${f.suggest ? ` list="${uid}-${f.suggest}"` : ''}>`;
    return `<div class="pm-field${f.max < 13 ? ' pm-short' : ''}"><label for="${key}">${esc(label)}</label>${note}${input}<p class="pm-left" aria-live="polite"></p></div>`;
  }
  function listField(f, label, hint) {
    const rows = data[f.key].map((item, i) => `<li class="pm-item"><div class="pm-item-head"><span>${i + 1}</span><button type="button" class="pm-quiet" data-drop="${f.key}.${i}" aria-label="${esc(`${t.remove}: ${label} ${i + 1}`)}">${esc(t.remove)}</button></div>
      ${f.fields.map((g) => field(g, `${f.key}.${i}.${g.key}`, `${f.key}.${g.key}`)).join('')}</li>`).join('');
    return `<div class="pm-list" role="group" aria-label="${esc(label)}"><span class="pm-label">${esc(label)}</span>${hint ? `<p class="pm-hint">${esc(hint)}</p>` : ''}
      ${rows ? `<ol>${rows}</ol>` : ''}${data[f.key].length < f.most ? `<button type="button" class="pm-btn" data-add="${f.key}">${esc(t.add[f.key])}</button>` : ''}</div>`;
  }
  const radios = (name, options, value) => options.map(([v, label]) => `<label class="pm-choice"><input type="radio" name="${uid}-${name}" value="${v}" data-look="${name}"${v === value ? ' checked' : ''}><span>${esc(label)}</span></label>`).join('');
  function drawForm() {
    const wasOpen = new Set([...root.querySelectorAll('details[open]')].map((d) => d.dataset.section));
    const first = !root.querySelector('details');
    const { look } = data;
    const lookPart = `<details data-section="look"${wasOpen.has('look') ? ' open' : ''}><summary><span>${esc(t.look)}</span></summary><div class="pm-fields">
        <fieldset class="pm-field"><legend>${esc(t.colour)}</legend><div class="pm-colours">${COLOURS.map((c) => `<label class="pm-swatch"><input type="radio" name="${uid}-colour" value="${c}" data-look="colour" aria-label="${c}"${c === look.colour ? ' checked' : ''}><span style="background:${c}"></span></label>`).join('')}<input type="color" value="${look.colour}" data-look="colour" aria-label="${esc(t.colour)}"></div></fieldset>
        <fieldset class="pm-field"><legend>${esc(t.heading)}</legend><div class="pm-choices">${radios('heading', [['sans', t.sans], ['serif', t.serif]], look.heading)}</div></fieldset>
        <fieldset class="pm-field"><legend>${esc(t.ground)}</legend><div class="pm-choices">${radios('ground', [['dark', t.dark], ['light', t.light]], look.ground)}</div></fieldset></div></details>`;
    $('.pm-form').innerHTML = `
      <p class="pm-intro">${esc(t.intro)}</p>
      <div class="pm-tools"><button type="button" class="pm-btn" data-do="example">${esc(t.example)}</button><button type="button" class="pm-quiet" data-do="clear">${esc(t.clear)}</button></div>
      <p class="pm-note" data-sample ${isSample ? '' : 'hidden'}>${esc(t.exampleNote)}</p>
      <p class="pm-note" data-undo hidden><button type="button" class="pm-quiet" data-do="undo">${esc(t.undo)}</button></p>
      <p class="pm-note" data-letters hidden>${esc(t.letters)}</p>
      ${sections.map((s, i) => `<details data-section="${s.key}"${first ? (i ? '' : ' open') : wasOpen.has(s.key) ? ' open' : ''}><summary><span>${esc(t.sections[s.key])}</span>${s.in === 'both' ? '' : `<small>${esc(s.in === 'deck' ? t.onlyDeck : t.onlyProfile)}</small>`}</summary>
        <div class="pm-fields">${s.fields.map((f) => field(f, f.key, f.key)).join('')}</div></details>${i ? '' : lookPart}`).join('')}
      <div class="pm-tools pm-files"><button type="button" class="pm-btn" data-do="save">${esc(t.save)}</button><label class="pm-btn"><input type="file" accept=".json,application/json" data-load>${esc(t.load)}</label></div>
      <p class="pm-problem" data-file-problem role="alert"></p><p class="pm-hint" data-kept role="status"></p>
      <datalist id="${uid}-certs">${suggestions.certs.map((v) => `<option value="${esc(v)}">`).join('')}</datalist>`;
  }

  /* ---------- the documents ---------- */
  // Until something is typed, the preview shows the made-up company in the colours already chosen.
  const drawn = () => (isEmpty(data) ? { ...example, look: data.look } : data);
  function build() { return layouts[view](printable(drawn()), measure); }
  const nameOf = (i) => `${t.page} ${i + 1} ${t.of} ${doc.pages.length}: ${t.sections[doc.pages[i].section]}`;
  function drawStage() {
    at = Math.min(at, doc.pages.length - 1);
    const page = doc.pages[at], big = $('.pm-big');
    const html = pageSvg(doc, page, `${uid}b`);
    if (big.markup !== html) { big.innerHTML = html; big.markup = html; }
    big.style.setProperty('--shape', doc.width / doc.height);
    big.setAttribute('aria-label', `${nameOf(at)}. ${t.jump}`);
    big.dataset.goto = page.section;
    big.dataset.shows = page.shows?.[0] || '';
    $('.pm-count').textContent = `${at + 1} ${t.of} ${doc.pages.length}`;
    [...$('.pm-pages').children].forEach((el, i) => { if (i === at) el.setAttribute('aria-current', 'true'); else el.removeAttribute('aria-current'); });
  }
  function turn(to) {
    at = Math.max(0, Math.min(doc.pages.length - 1, to));
    drawStage();
    const strip = $('.pm-pages'), el = strip.children[at];
    if (el && strip.scrollWidth > strip.clientWidth) strip.scrollTo({ left: el.offsetLeft - strip.offsetLeft - (strip.clientWidth - el.offsetWidth) / 2, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  // The slide that shows the answer being typed comes to the front.
  function follow(field) {
    if (!doc || isEmpty(data)) return;
    const path = field.dataset.path || field.dataset.image || '', key = path.split('.')[0];
    const section = field.closest('details')?.dataset.section;
    if (doc.pages[at].shows ? doc.pages[at].shows.includes(key) : doc.pages[at].section === section) return;
    let to = doc.pages.findIndex((p) => p.shows?.includes(key));
    if (to < 0) to = doc.pages.findIndex((p) => p.section === section);
    if (to >= 0) turn(to);
  }
  function draw() {
    if (!measure) return;
    doc = build();
    const stage = $('.pm-pages');
    stage.dataset.view = view;
    $('.pm-showing').hidden = !isEmpty(data);
    doc.pages.forEach((page, i) => {
      let el = stage.children[i];
      if (!el) { el = document.createElement('button'); el.type = 'button'; el.className = 'pm-page'; stage.append(el); }
      const html = pageSvg(doc, page, uid);
      if (el.markup !== html) { el.innerHTML = html; el.firstElementChild?.setAttribute('role', 'img'); el.firstElementChild?.removeAttribute('aria-hidden'); el.markup = html; }
      el.dataset.at = i;
      el.firstElementChild?.setAttribute('aria-label', nameOf(i));
    });
    while (stage.children.length > doc.pages.length) stage.lastChild.remove();
    drawStage();
    const { look, ...words } = data;
    $('[data-letters]').hidden = !UNPRINTABLE.test(JSON.stringify(words, (k, v) => (typeof v === 'string' && v.startsWith('data:') ? '' : v)));
  }
  function changed({ now = false } = {}) {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      draw();
      const ok = await saveDraft({ data, isSample });
      const kept = $('[data-kept]');
      if (kept) kept.textContent = ok ? t.kept : t.notKept;
    }, now ? 0 : 180);
  }
  const say = (text) => { $('.pm-status').textContent = text; };

  function give(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }
  const slug = () => data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'company';
  async function download(kind, button) {
    if (!data.name.trim()) {
      say(t.needName);
      show('edit');
      root.querySelector('[data-section="business"]').open = true;
      $('[data-path="name"]').focus();
      return;
    }
    button.disabled = true;
    say(t.making);
    try {
      const make = kind === 'pdf' ? (await import('./render/pdf.js')).pdf : (await import('./render/pptx.js')).pptx;
      const label = view === 'profile' ? 'company-profile' : 'pitch-deck';
      give(await make(build(), `${data.name}: ${t[view]}`), `${slug()}-${label}.${kind}`);
      say(t.done);
    } catch (error) {
      console.error(error);
      say(t.failed);
    } finally { button.disabled = false; }
  }

  /* ---------- presenting: the deck, full screen ---------- */
  function drawShow() {
    const show = $('.pm-show');
    if (!show.open) return;
    show.querySelector('.pm-show-page').innerHTML = pageSvg(doc, doc.pages[at], `${uid}c`);
    show.querySelector('.pm-show-bar span').textContent = `${at + 1} ${t.of} ${doc.pages.length}`;
  }
  function present() {
    const show = $('.pm-show');
    show.showModal();
    show.requestFullscreen?.().catch(() => {});
    drawShow();
  }
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) $('.pm-show')?.close(); });

  /* ---------- the frame around both ---------- */
  function show(side) {
    root.dataset.side = side;
    root.querySelectorAll('[data-side-to]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.sideTo === side)));
  }
  function drawFrame() {
    // On a phone, someone new sees what they will get before the questions.
    const side = root.dataset.side || (isEmpty(data) ? 'see' : 'edit');
    root.lang = 'en';
    root.innerHTML = `
      <div class="pm-switch"><button type="button" data-side-to="edit">${esc(t.edit)}</button><button type="button" data-side-to="see">${esc(t.see)}</button></div>
      <div class="pm-left-side"><form class="pm-form" autocomplete="off"></form></div>
      <div class="pm-right-side"><div class="pm-bar"><div class="pm-views" role="group">${['deck', 'profile'].map((v) => `<button type="button" data-view="${v}" aria-pressed="${v === view}">${esc(t[v])}</button>`).join('')}</div>
        <div class="pm-downloads"><button type="button" class="pm-btn" data-do="present"${view === 'deck' ? '' : ' hidden'}>${esc(t.present)}</button><button type="button" class="pm-btn pm-main" data-get="pdf">${esc(t.pdf)}</button><button type="button" class="pm-btn" data-get="pptx" title="${esc(t.pptxNote)}"${view === 'deck' ? '' : ' hidden'}>${esc(t.pptx)}</button></div></div>
        <p class="pm-status" role="status"></p><p class="pm-showing" hidden>${esc(t.showing)}</p>
        <div class="pm-stage"><button type="button" class="pm-big"></button><div class="pm-turn"><button type="button" class="pm-btn" data-turn="-1" aria-label="${esc(t.back)}">←</button><span class="pm-count"></span><button type="button" class="pm-btn" data-turn="1" aria-label="${esc(t.next)}">→</button></div></div>
        <div class="pm-pages"></div></div>
      <dialog class="pm-show" aria-label="${esc(t.deck)}"><div class="pm-show-page" tabindex="-1" autofocus></div><div class="pm-show-bar"><button type="button" data-turn="-1" aria-label="${esc(t.back)}">←</button><span></span><button type="button" data-turn="1" aria-label="${esc(t.next)}">→</button><button type="button" data-do="leave">${esc(t.leave)}</button></div></dialog>`;
    drawForm();
    show(side);
    draw();
  }
  const replaceAll = (next) => { data = next; drawForm(); changed({ now: true }); };

  root.addEventListener('focusin', (e) => { if (e.target.dataset.path || e.target.dataset.image) follow(e.target); });
  root.addEventListener('keydown', (e) => {
    const showing = $('.pm-show').open;
    if (!showing && !e.target.closest('.pm-stage, .pm-pages')) return;
    const step = { ArrowRight: 1, ArrowDown: 1, PageDown: 1, ArrowLeft: -1, ArrowUp: -1, PageUp: -1 }[e.key] || (showing && e.key === ' ' && !e.target.closest('button') ? 1 : 0);
    if (!step) return;
    e.preventDefault();
    turn(at + step);
    drawShow();
  });
  root.addEventListener('submit', (e) => e.preventDefault());
  root.addEventListener('input', (e) => {
    const el = e.target;
    if (el.dataset.path) {
      set(el.dataset.path, el.value);
      const left = el.maxLength - el.value.length;
      el.parentElement.querySelector('.pm-left').textContent = left <= Math.max(5, el.maxLength * 0.15) ? `${left} ${t.left}` : '';
      follow(el);
      changed();
    } else if (el.dataset.look) {
      data.look[el.dataset.look] = el.value;
      if (el.dataset.look === 'colour') {
        const picker = root.querySelector('input[type="color"]');
        picker.value = el.value;
        root.querySelectorAll('.pm-swatch input').forEach((r) => { r.checked = r.value === el.value; });
      }
      changed();
    }
  });
  root.addEventListener('change', async (e) => {
    const el = e.target, file = el.files?.[0];
    if (!file) return;
    if (el.dataset.image) {
      const path = el.dataset.image;
      try { set(path, await readImage(file, { keepShape: 'shape' in el.dataset })); } catch { el.closest('.pm-field').querySelector('.pm-problem').textContent = t.badImage; el.value = ''; return; }
      drawForm();
      document.getElementById(id(path))?.focus({ preventScroll: true });
      changed();
    } else if ('load' in el.dataset) {
      try {
        const saved = JSON.parse(await file.text());
        // 'profile-maker' is the tool's first name. It stays here and in store.js so older saved work still opens.
        if (saved?.kind !== 'profile-maker') throw new Error('Not a saved copy');
        isSample = false;
        replaceAll(normalise(saved.data));
      } catch { $('[data-file-problem]').textContent = t.badFile; }
      el.value = '';
    }
  });
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) { if (e.target.closest('.pm-show-page')) { turn(at + 1); drawShow(); } return; }
    if (b.dataset.turn) { turn(at + Number(b.dataset.turn)); drawShow(); return; }
    // On a wide screen a small page comes to the front; on a phone it leads to its questions.
    if (b.dataset.at) { at = Number(b.dataset.at); drawStage(); if ($('.pm-stage').offsetParent) return; }
    const { add, drop, unimage, view: to, sideTo, get: kind } = b.dataset;
    const goto = b.dataset.goto || (b.dataset.at && doc.pages[at].section);
    if (add) {
      const f = sections.flatMap((s) => s.fields).find((x) => x.key === add);
      data[add].push(blankItem(f));
      drawForm();
      document.getElementById(id(`${add}.${data[add].length - 1}.${f.fields[0].key}`))?.focus();
      changed();
    } else if (drop) {
      const [key, i] = drop.split('.');
      data[key].splice(Number(i), 1);
      drawForm();
      root.querySelector(`[data-add="${key}"]`)?.focus();
      changed();
    } else if (unimage) { set(unimage, ''); drawForm(); document.getElementById(id(unimage))?.focus({ preventScroll: true }); changed(); }
    else if (to) {
      view = to;
      root.querySelectorAll('[data-view]').forEach((v) => { if (v.tagName === 'BUTTON') v.setAttribute('aria-pressed', String(v.dataset.view === view)); });
      $('[data-get="pptx"]').hidden = $('[data-do="present"]').hidden = view !== 'deck';
      at = 0;
      say('');
      $('.pm-pages').replaceChildren();
      draw();
    } else if (sideTo) { show(sideTo); root.scrollIntoView({ block: 'start' }); }
    else if (kind) download(kind, b);
    else if (goto) {
      show('edit');
      const section = root.querySelector(`details[data-section="${goto}"]`);
      section.open = true;
      section.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      const shows = doc.pages[at].shows?.[0];
      (shows && section.querySelector(`[data-path="${shows}"]`) || section.querySelector('summary')).focus({ preventScroll: true });
    } else if (b.dataset.do === 'example') { before = isSample ? before : data; isSample = true; replaceAll(structuredClone(example)); }
    else if (b.dataset.do === 'present') present();
    else if (b.dataset.do === 'leave') { if (document.fullscreenElement) document.exitFullscreen(); $('.pm-show').close(); }
    else if (b.dataset.do === 'clear') {
      if (!armed) { armed = setTimeout(() => { armed = null; b.textContent = t.clear; }, 4000); b.textContent = t.sure; return; }
      clearTimeout(armed); armed = null;
      before = data; isSample = false;
      replaceAll(blank());
      clearDraft();
      $('[data-undo]').hidden = false;
      $('[data-do="undo"]').focus();
    } else if (b.dataset.do === 'undo') { if (before) replaceAll(before); }
    else if (b.dataset.do === 'save') give(new Blob([JSON.stringify({ kind: 'profile-maker', version: 1, data })], { type: 'application/json' }), `${slug()}-saved-copy.json`);
  });

  const draft = await readDraft();
  if (draft?.data) { data = normalise(draft.data); isSample = Boolean(draft.isSample); }
  drawFrame();
  measure = await loadFonts();
  draw();
  const { cover, projects } = await samplePictures();
  example = normalise({ ...sample, cover, projects: sample.projects.map((p, i) => ({ ...p, photo: projects[i] })) });
  if (isEmpty(data)) draw();
}
