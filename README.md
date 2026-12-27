# Pitchstone

Fill in one form and download a company profile (PDF) and a pitch deck (PDF or an editable PowerPoint file). Made for Malaysian businesses.

- **Private.** What you type and the pictures you add stay in your browser. There is no server and no account.
- **One set of answers, two documents.** Empty answers are left out, so nothing prints half-finished.
- **One look, any brand.** Both are built around an arch in your own colour, on dark or light pages. The arch in the corner of each slide gains a stone as the deck goes on.
- **Present from the browser.** Full screen, with the arrow keys.
- **Local.** Room for SSM, MOF, CIDB and Halal registrations.

Use it at https://keystoneit.my/resources/pitchstone/

It was called Profile Maker until version 2. Saved copies from then still open.

## Run it yourself

```sh
npm install
npm run dev
```

`npm run build` writes a folder of plain files that any web host can serve. `npm test` checks that the longest allowed answers still fit on every page.

## Put it in your own site

```js
import { mount } from './src/mount.js';
mount(document.querySelector('.pm')); // an empty element with the class "pm"
```

It uses the page's `--bg`, `--fg`, `--tint`, `--pen` and `--sans` CSS variables when they exist.

## How it works

| File | What it does |
| --- | --- |
| `src/schema.js` | Every question, its length limit and which document it feeds |
| `src/words.js` | The form's words |
| `src/layout/` | Places text, shapes and pictures on A4 pages and 16:9 slides |
| `src/layout/arch.js` | The arch, the windows and the columns, as plain points |
| `src/sample-pictures.js` | The drawings that stand in for the example's photos |
| `src/render/` | Draws those pages as the preview, a PDF or a PowerPoint file |

## Known limits

- The bundled fonts cover Latin letters. Chinese, Tamil and Jawi text is left out of the documents, and the form says so.
- PowerPoint files use Arial or Georgia, which every computer has, so lines can break slightly differently from the PDF.

## Licence

MIT, by [Keystone Integrated Technologies](https://keystoneit.my). The fonts in `src/fonts` are Geist and Instrument Serif, under the SIL Open Font License.
