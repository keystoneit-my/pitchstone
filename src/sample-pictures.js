// The made-up company's photos are drawings, so nobody takes them for real work. They are turned into
// JPGs when the example opens, the same kind of file a person's own photo becomes.
const INK = '#23211d', WALL = '#d9d3c4', LIGHT = '#efeadd', WOOD = '#b98d62', DEEP = '#9a714a', TOP = '#f8f5ec', BLUE = '#1f3fbf', NIGHT = '#17307f', STEEL = '#a9a698';
const r = (x, y, w, h, fill, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${more}/>`;
const shade = (x, y, w, h, o = 0.12) => r(x, y, w, h, '#000', `opacity="${o}"`);
// A cupboard front with a shadow gap round it and a slim handle.
const front = (x, y, w, h, fill, handle) => r(x, y, w, h, shadeOf(fill)) + r(x + 2, y + 2, w - 4, h - 4, fill)
  + (handle === 'top' ? r(x + w / 2 - 18, y + 10, 36, 4, INK, 'rx="2"') : handle === 'left' ? r(x + 10, y + h / 2 - 22, 4, 44, INK, 'rx="2"') : handle === 'right' ? r(x + w - 14, y + h / 2 - 22, 4, 44, INK, 'rx="2"') : '');
const shadeOf = (c) => ({ [BLUE]: NIGHT, [WOOD]: DEEP, [LIGHT]: '#cfc8b8' }[c] || INK);
const lamp = (x, drop) => r(x - 1, 0, 2, drop, INK) + `<path d="M${x - 34} ${drop + 34}a34 34 0 0 1 68 0z" fill="${INK}"/><ellipse cx="${x}" cy="${drop + 35}" rx="26" ry="5" fill="#ffe9b0"/>`;
const tap = (x, y) => `<path d="M${x} ${y}v-52a17 17 0 0 1 34 0v10" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`;
const plant = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})">${[-38, -20, 0, 20, 38].map((a) => `<path d="M0 -26q-13 -34 0 -72q13 38 0 72z" fill="${a % 40 ? '#4f6b4a' : '#6b8a61'}" transform="rotate(${a} 0 -26)"/>`).join('')}<path d="M-20 -30h40l-6 30h-28z" fill="${TOP}"/></g>`;
const tiles = (x, y, w, h, tw, th, fill, line) => { let out = r(x, y, w, h, line); for (let j = 0; j * th < h; j++) for (let i = -1; i * tw < w; i++) { const a = Math.max(x, x + i * tw + (j % 2 ? tw / 2 : 0)), b = Math.min(x + w, x + (i + 1) * tw + (j % 2 ? tw / 2 : 0)); if (b - a > 3) out += r(a, y + j * th, b - a - 2, Math.min(th - 2, h - j * th), fill); } return out; };
const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg>`;

export const scenes = {
  // Tall: blue island in front, timber wall behind, light through an arched window.
  cover: svg(980, 1190, r(0, 0, 980, 1190, WALL)
    + `<path d="M250 640V330a240 240 0 0 1 480 0v310z" fill="${TOP}"/><path d="M268 640V330a222 222 0 0 1 444 0v310z" fill="#bcd0e6"/><path d="M268 640V520q110 -60 220 -10t224 -30v160z" fill="#7f9a78"/>` + r(485, 108, 10, 532, TOP) + r(268, 380, 444, 9, TOP)
    + front(0, 300, 200, 560, WOOD, 'right') + front(780, 300, 200, 560, WOOD, 'left') + shade(200, 300, 12, 560) + shade(768, 300, 12, 560)
    + r(200, 640, 580, 22, TOP) + front(200, 662, 194, 200, LIGHT, 'top') + front(394, 662, 194, 200, LIGHT, 'top') + front(588, 662, 192, 200, LIGHT, 'top') + tap(520, 640) + plant(300, 640, 1.1)
    + r(0, 860, 980, 330, '#8d8472') + r(0, 860, 980, 10, '#7a7262')
    + shade(60, 1120, 860, 40, 0.2) + r(90, 850, 800, 30, TOP) + r(90, 880, 800, 260, NIGHT) + [0, 1, 2, 3].map((i) => front(96 + i * 197, 886, 197, 250, BLUE, i % 2 ? 'left' : 'right')).join('')
    + `<path d="M590 850q4 -40 60 -40t60 40z" fill="${LIGHT}"/><circle cx="628" cy="808" r="17" fill="#d58b3b"/><circle cx="660" cy="802" r="18" fill="#c4562f"/>` + lamp(300, 190) + lamp(490, 150) + lamp(680, 190)),
  // Raised cabinets on steel legs.
  terrace: svg(960, 784, r(0, 0, 960, 784, LIGHT) + tiles(0, 300, 960, 170, 96, 34, TOP, '#d8d1c0')
    + [0, 1, 2, 3, 4].map((i) => (i === 2 ? '' : front(i * 192, 90, 192, 210, BLUE, i % 2 ? 'left' : 'right'))).join('') + `<path d="M400 300l34 -90h92l34 90z" fill="${STEEL}"/>` + r(446, 60, 68, 150, STEEL) + r(400, 296, 160, 10, INK)
    + r(0, 470, 960, 20, INK) + r(390, 462, 180, 8, STEEL) + [0, 1, 2, 3, 4].map((i) => front(i * 192, 490, 192, 170, WOOD, 'top')).join('')
    + r(0, 660, 960, 124, '#8d8472') + shade(0, 660, 960, 26, 0.3) + [20, 190, 382, 574, 766, 934].map((x) => r(x - 5, 660, 10, 54, STEEL)).join('') + tap(720, 470) + plant(110, 470, 0.8)),
  // An office pantry: tall unit, long table, stools.
  pantry: svg(960, 784, r(0, 0, 960, 784, '#c9d0dc') + r(0, 0, 960, 60, '#b9c1cf') + front(40, 130, 220, 500, BLUE, 'right') + front(260, 130, 220, 230, WOOD) + r(282, 160, 176, 120, INK) + r(296, 174, 120, 92, '#3c4a63') + front(260, 440, 220, 190, BLUE, 'top') + r(260, 420, 700, 20, TOP) + front(480, 440, 240, 190, BLUE, 'top') + front(720, 440, 240, 190, BLUE, 'top')
    + r(540, 210, 360, 12, WOOD) + [570, 610, 650, 700, 740, 780].map((x, i) => r(x, 172, 26, 38, i % 2 ? TOP : BLUE, 'rx="4"')).join('') + plant(850, 210, 0.7) + plant(590, 420, 0.7)
    + r(0, 630, 960, 154, '#7d8596') + shade(120, 744, 760, 24, 0.25) + r(100, 560, 800, 24, WOOD) + r(140, 584, 14, 170, INK) + r(846, 584, 14, 170, INK) + [270, 440, 610, 740].map((x) => `<ellipse cx="${x}" cy="640" rx="42" ry="10" fill="${INK}"/>` + r(x - 4, 640, 8, 104, INK) + r(x - 28, 740, 56, 8, INK)).join('') + lamp(330, 60) + lamp(650, 60)),
  // A show unit at night: timber and a lit shelf.
  show: svg(960, 784, r(0, 0, 960, 784, '#33302a') + front(0, 70, 240, 590, WOOD, 'right') + front(720, 70, 240, 590, WOOD, 'left') + front(240, 70, 160, 190, WOOD) + front(400, 70, 160, 190, WOOD) + front(560, 70, 160, 190, WOOD)
    + r(240, 260, 480, 160, '#e9d6ab') + r(240, 260, 480, 10, '#fff3cf') + tiles(240, 275, 480, 145, 60, 60, '#e2cfa4', '#cdb98c') + r(240, 420, 480, 18, TOP) + front(240, 438, 240, 222, LIGHT, 'top') + front(480, 438, 240, 222, LIGHT, 'top') + r(300, 412, 130, 8, INK) + tap(590, 420) + r(660, 370, 22, 50, BLUE, 'rx="6"') + r(688, 384, 18, 36, TOP, 'rx="5"')
    + r(0, 660, 960, 124, '#221f1a') + shade(0, 660, 960, 14, 0.4)),
};

export async function samplePictures() {
  const jpg = async (source) => {
    const img = new Image();
    img.src = `data:image/svg+xml,${encodeURIComponent(source)}`;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth; canvas.height = img.naturalHeight;
    canvas.getContext('2d').drawImage(img, 0, 0);
    return canvas.toDataURL('image/jpeg', 0.88);
  };
  const [cover, ...projects] = await Promise.all(['cover', 'terrace', 'pantry', 'show'].map((k) => jpg(scenes[k])));
  return { cover, projects };
}
