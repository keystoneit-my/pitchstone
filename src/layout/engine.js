import { trim } from './arch.js';

// A page is a flat list of rectangles, shapes, pictures and blocks of text, in points. The preview, the PDF
// and the PowerPoint file are all drawn from that list, so they can't disagree about where things go.
// Large letters sit closer together. In ems, by font and size.
export const tracking = (font, size) => (font === 'serif' ? -0.01 : size >= 28 ? -0.04 : size >= 17 ? -0.02 : 0);

export class Doc {
  constructor({ width, height, measure }) { Object.assign(this, { width, height, measure, pages: [] }); }

  page(section, fill) {
    const page = { section, items: [] };
    this.pages.push(page);
    this.current = page;
    if (fill) this.rect({ x: 0, y: 0, w: this.width, h: this.height, fill });
    return page;
  }

  // Where things are being drawn: the newest page, unless `current` is set to an earlier one.
  get now() { return this.current; }
  rect(box) { this.now.items.push({ kind: 'rect', ...box }); }
  shape(points, fill) {
    const kept = trim(points, this.width, this.height);
    if (kept.length < 3) return;
    const xs = kept.map((p) => p[0]), ys = kept.map((p) => p[1]), x = Math.min(...xs), y = Math.min(...ys);
    this.now.items.push({ kind: 'shape', points: kept, fill, x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y });
  }
  // `clip` cuts the picture to a shape. `back` is the page colour, for files that can't hold a clear edge.
  picture(box) { this.now.items.push({ kind: 'image', fit: 'cover', ...box }); }

  width_(s, font = 'sans', size = 10) { return this.measure(s, font, size) + tracking(font, size) * size * [...s].length; }

  // Breaks text into lines the way the page will show them.
  wrap(value, { font = 'sans', size, w }) {
    const fits = (s) => this.width_(s, font, size) <= w;
    const lines = [];
    for (const para of String(value).trim().split(/\n+/)) {
      let line = '';
      for (let word of para.split(/\s+/).filter(Boolean)) {
        if (line && fits(`${line} ${word}`)) { line += ` ${word}`; continue; }
        if (line) lines.push(line);
        // A single word wider than the column (a long web address) is cut where it has to be.
        while (!fits(word) && word.length > 1) {
          let n = word.length - 1;
          while (n > 1 && !fits(word.slice(0, n))) n--;
          lines.push(word.slice(0, n));
          word = word.slice(n);
        }
        line = word;
      }
      if (line) lines.push(line);
    }
    return lines;
  }

  height_(value, o) { return value ? this.wrap(value, o).length * (o.lead || o.size * 1.4) : 0; }

  // Draws text from its top edge down and returns the height used.
  text(value, o) {
    if (!value) return 0;
    const lead = o.lead || o.size * 1.4;
    const lines = this.wrap(value, o);
    const h = lines.length * lead;
    const font = o.font || 'sans', align = o.align || 'left';
    // Where each line starts is settled here, so every kind of file puts it in the same place.
    const starts = lines.map((line) => (align === 'left' ? o.x : o.x + (o.w - this.width_(line, font, o.size)) / (align === 'center' ? 2 : 1)));
    this.now.items.push({ kind: 'text', ...o, font, align, lead, h, lines, starts, track: tracking(font, o.size) * o.size, value: String(value).trim() });
    return h;
  }

  // The largest size that fits the box, so a short line is loud and a long one still fits.
  fit(value, { sizes, ratio = 1.15, h, ...o }) {
    let last;
    for (const size of sizes) {
      last = { ...o, size, lead: size * ratio };
      const longest = Math.max(...String(value).split(/\s+/).map((word) => this.width_(word, o.font, size)));
      if (longest <= o.w && this.height_(value, last) <= h) return last;
    }
    return last;
  }
}

// Numbers side by side share one size: the largest that suits all of them.
export const fitRow = (doc, values, o) => values.map((v) => doc.fit(v || ' ', o)).reduce((a, b) => (b.size < a.size ? b : a));

// Width over height, read from a PNG's own header (logos are always kept as PNG).
export function pngShape(src) {
  try {
    const at = (i) => head.charCodeAt(i) * 2 ** 24 + head.charCodeAt(i + 1) * 65536 + head.charCodeAt(i + 2) * 256 + head.charCodeAt(i + 3);
    const head = atob(src.split(',')[1].slice(0, 32));
    return at(16) / at(20) || 1;
  } catch { return 1; }
}

export const has = (...values) => values.some((v) => (typeof v === 'string' ? v.trim() : v));
export const filled = (items) => items.filter((item) => Object.values(item).some((v) => v && v.trim()));
