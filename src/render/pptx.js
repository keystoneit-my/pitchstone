// An editable PowerPoint file: real text boxes, in fonts every computer already has.
import PptxGenJS from 'pptxgenjs';
import { placed } from './pictures.js';

const inch = (pt) => pt / 72;
const fonts = { sans: 'Arial', bold: 'Arial', serif: 'Georgia' };

export async function pptx(doc, title) {
  const out = new PptxGenJS();
  out.defineLayout({ name: 'deck', width: inch(doc.width), height: inch(doc.height) });
  out.layout = 'deck';
  out.title = title;
  for (const page of doc.pages) {
    const slide = out.addSlide();
    for (const it of page.items) {
      if (it.kind === 'rect') {
        if (it.w === doc.width && it.h === doc.height) slide.background = { color: it.fill.slice(1) };
        else slide.addShape('rect', { x: inch(it.x), y: inch(it.y), w: inch(it.w), h: inch(it.h), fill: { color: it.fill.slice(1) }, line: { type: 'none' } });
      } else if (it.kind === 'shape') {
        slide.addShape(out.shapes.CUSTOM_GEOMETRY, { x: inch(it.x), y: inch(it.y), w: inch(it.w), h: inch(it.h), fill: { color: it.fill.slice(1) }, line: { type: 'none' },
          points: [...it.points.map((p, i) => ({ x: inch(p[0] - it.x), y: inch(p[1] - it.y), ...(i ? {} : { moveTo: true }) })), { close: true }] });
      } else if (it.kind === 'image') {
        const p = await placed(it);
        slide.addImage({ data: p.src, x: inch(p.x), y: inch(p.y), w: inch(p.w), h: inch(p.h) });
      } else {
        // Arial and Georgia run a little wider than the fonts in the PDF.
        const size = it.size * (it.font === 'serif' ? 0.76 : 0.92);
        slide.addText(it.value.replace(/\n+/g, '\n'), {
          x: inch(it.x), y: inch(it.y), w: inch(it.w), h: inch(it.h), margin: 0, valign: 'top', align: it.align, fit: 'shrink',
          fontFace: fonts[it.font], bold: it.font === 'bold' && it.size < 28, charSpacing: Math.round(it.track * 5) / 10, fontSize: Math.round(size * 10) / 10, color: it.color.slice(1), lineSpacing: Math.round(it.lead * 10) / 10,
        });
      }
    }
  }
  return out.write({ outputType: 'blob' });
}
