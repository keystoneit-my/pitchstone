// The live preview.
const esc = (v) => String(v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const families = { sans: 'PM Sans', bold: 'PM Bold', serif: 'PM Serif' };
export const baseline = (item, i) => item.y + i * item.lead + (item.lead - item.size) / 2 + item.size * 0.79;

const path = (points) => points.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ');

// `uid` keeps the cut-outs of two drawings of the same page apart.
export function pageSvg(doc, page, uid = 'a') {
  const id = `c${doc.width | 0}-${doc.pages.indexOf(page)}-${uid}`;
  const parts = page.items.map((it, n) => {
    if (it.kind === 'rect') return `<rect x="${it.x}" y="${it.y}" width="${it.w}" height="${it.h}" fill="${it.fill}"/>`;
    if (it.kind === 'shape') return `<polygon points="${path(it.points)}" fill="${it.fill}"/>`;
    if (it.kind === 'image') return `${it.clip ? `<clipPath id="${id}-${n}"><polygon points="${path(it.clip)}"/></clipPath>` : ''}<image${it.clip ? ` clip-path="url(#${id}-${n})"` : ''} href="${it.src}" x="${it.x}" y="${it.y}" width="${it.w}" height="${it.h}" preserveAspectRatio="${it.fit === 'cover' ? 'xMidYMid slice' : 'xMinYMid meet'}"/>`;
    return it.lines.map((line, i) => `<text x="${it.starts[i].toFixed(2)}" y="${baseline(it, i).toFixed(2)}" font-size="${it.size}" font-family="${families[it.font]}" fill="${it.color}"${it.track ? ` letter-spacing="${it.track.toFixed(3)}"` : ''}>${esc(line)}</text>`).join('');
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${doc.width} ${doc.height}" aria-hidden="true" style="font-kerning:none;font-variant-ligatures:none">${parts.join('')}</svg>`;
}
