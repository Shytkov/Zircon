// Builds the service pages sluzby/<slug>/index.html from one layout and the texts of each service.
//
//   npm run build:sluzby          → writes the pages
//   npm run build:sluzby -- --check → only checks that the committed pages match the data (part of npm run check)
//
// Layout (header, footer, booking popup): content/sluzby/_layout.html
// Texts, photos and prices of a service: content/sluzby/<slug>.json (strings may contain HTML such as <strong>, &nbsp;)
// The order of SERVICES is the order of the "Sluzby" submenu.

import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import * as prettier from 'prettier';

export const SERVICES = [
  'panoramaticky-rontgen',
  'dentalna-hygiena',
  'zubne-implantaty',
  'zubna-chirurgia',
  'bielenie-zubov',
  'korunky-a-mostiky',
  'zubne-vyplne',
];

const root = fileURLToPath(new URL('..', import.meta.url));
const content = join(root, 'content', 'sluzby');

const icon = (name) => `<i data-lucide="${name}" aria-hidden="true"></i>`;
const attr = (value) =>
  String(value)
    .replace(/&(?![a-z#0-9]+;)/gi, '&amp;')
    .replace(/"/g, '&quot;');
const SIZES = '(max-width: 900px) 100vw, 45vw';
const lf = (text) => text.replace(/\r\n/g, '\n');

function image(cls, img, { lazy = false, width = img.width, height = img.height } = {}) {
  return `<img
    class="${cls}"
    src="${attr(img.src)}"
    ${img.srcset ? `srcset="${attr(img.srcset)}" sizes="${SIZES}"` : ''}
    alt="${attr(img.alt)}"
    width="${width}"
    height="${height}"
    ${lazy ? 'loading="lazy"' : ''}
  />`;
}

function hero(s) {
  return `<section class="section service">
    <div class="container section__content">
      <div class="service__body">
        <div class="service__text">
          <a class="service__back" href="/sluzby/">${icon('chevron-left')}Naše služby</a>
          <h1 class="section-title">${s.title}</h1>
          <span class="accent-line"></span>
          <p class="service__lead">${s.lead}</p>
          <div class="service__actions">
            <a href="/#kontakt" class="btn btn--pink" data-modal-open>Dohodnúť termín</a>
            <a href="${attr(s.price?.href ?? '/cennik/')}" class="btn btn--blue">Cenník</a>
          </div>
        </div>
        ${image(s.hero.inset ? 'service__image service__image--inset' : 'service__image', s.hero)}
      </div>
    </div>
  </section>`;
}

function about(a) {
  const four = a.facts.length === 4 ? ' service-facts--four' : '';
  return `<!-- What it is -->
  <section class="section service-part" id="o-osetreni" data-reveal="facts">
    <div class="container section__content">
      <div class="block-head service-part__text">
        <p class="eyebrow">${icon(a.eyebrow.icon)}${a.eyebrow.text}</p>
        <h2 class="block-title">${a.title}</h2>
        <p class="block-lead">${a.text}</p>
      </div>
      <ul class="service-facts${four}">
        ${a.facts
          .map(
            (f) => `<li class="card card--accent service-facts__item">
              ${icon(f.icon)}
              <span>${f.text}</span>
            </li>`,
          )
          .join('\n')}
      </ul>
    </div>
  </section>`;
}

function audience(w) {
  return `<!-- When it is needed -->
  <section class="section section--gray service-part" id="indikacie" data-reveal="background">
    <div class="container section__content">
      <div class="block-head">
        <p class="eyebrow">${icon('stethoscope')}${w.eyebrow}</p>
        <h2 class="block-title">${w.title}</h2>
      </div>
      <ul class="service-grid">
        ${w.cards
          .map(
            (c) => `<li class="card">
              <h3 class="card__title">${c.title}</h3>
              <p class="card__text">${c.text}</p>
            </li>`,
          )
          .join('\n')}
      </ul>
    </div>
  </section>`;
}

const note = (text) => (text ? `<p class="service-note">${icon('info')}<span>${text}</span></p>` : '');

function steps(st) {
  return `<!-- How it goes -->
  <section class="section service-part">
    <div class="container section__content">
      <div class="block-head">
        <p class="eyebrow">${icon('list-checks')}Priebeh</p>
        <h2 class="block-title">${st.title}</h2>
      </div>
      <ol class="service-steps">
        ${st.items
          .map(
            (it, i) => `<li class="service-steps__item">
              ${image('service-steps__image', it.image, { lazy: true, width: 800, height: 533 })}
              <span class="service-steps__num">${i + 1}</span>
              <h3 class="card__title">${it.title}</h3>
              <p class="card__text">${it.text}</p>
            </li>`,
          )
          .join('\n')}
      </ol>${note(st.note)}
    </div>
  </section>`;
}

function price(p) {
  const priceRows = p.rows ?? [];
  const two = priceRows.some((r) => r.price2);
  const head = two
    ? '<th class="price-table__price">Poistenec</th><th class="price-table__price">Priama platba</th>'
    : '<th class="price-table__price">Cena</th>';
  const rows = priceRows
    .map(
      (r) => `<tr>
        <td class="price-table__name">${r.name}</td>
        <td class="price-table__price">${r.price}</td>
        ${two ? `<td class="price-table__price">${r.price2 || r.price}</td>` : ''}
      </tr>`,
    )
    .join('\n');
  return `<!-- Price -->
  <section class="section section--gray service-part">
    <div class="container section__content">
      <div class="block-head">
        <p class="eyebrow">${icon('badge-euro')}Cena</p>
        <h2 class="block-title">Koľko to stojí</h2>
      </div>
      ${
        rows
          ? `<div class="price-table__wrap">
        <table class="price-table${two ? ' price-table--two' : ''}">
          <thead>
            <tr>
              <th class="price-table__name">Výkon</th>
              ${head}
            </tr>
          </thead>
          <tbody>
            ${rows}
          </tbody>
        </table>
      </div>`
          : ''
      }${p.itemNames ? `<div data-service-price-items="${attr(JSON.stringify(p.itemNames))}"><p class="service-note" role="status">Aktuálne ceny nájdete v cenníku.</p></div>` : ''}${note(p.note)}
      <div class="service__actions">
        <a href="/#kontakt" class="btn btn--pink" data-modal-open>Dohodnúť termín</a>
        <a href="${attr(p.href ?? '/cennik/')}" class="btn btn--blue">${p.linkLabel ?? 'Celý cenník'}</a>
      </div>
    </div>
  </section>`;
}

/** The whole page of one service; pages without "about" are placeholders with the header block only. */
export function renderPage(layout, s, all) {
  const parts = [hero(s)];
  if (s.about) parts.push(about(s.about), audience(s.audience), steps(s.steps), price(s.price));
  const menu = all
    .map(
      (o) =>
        `<li><a href="/sluzby/${o.slug}/"${o.slug === s.slug ? ' aria-current="page"' : ''}>${o.title}</a></li>`,
    )
    .join('\n');
  if (!s.seoTitle?.trim() || !s.description?.trim()) {
    throw new Error('Missing SEO title or description: ' + s.slug);
  }
  const generated = `<!-- Generated from content/sluzby/${s.slug}.json by npm run build:sluzby – do not edit by hand -->`;
  return layout
    .replace('<!doctype html>', `<!doctype html>\n${generated}`)
    .replace('{{seoTitle}}', () => attr(s.seoTitle).replace(/</g, '&lt;'))
    .replace('{{description}}', () => attr(s.description))
    .replace('{{menu}}', menu)
    .replace(
      /^ *{{priceScript}}\n/m,
      s.price?.itemNames ? '    <script src="/pricing.js" defer></script>\n' : '',
    )
    .replace('{{main}}', `<main>\n${parts.join('\n\n')}\n</main>`);
}

export async function buildAll() {
  // Git on Windows may check files out with CRLF: work in LF, git converts on commit
  const layout = lf(await readFile(join(content, '_layout.html'), 'utf8'));
  const all = await Promise.all(
    SERVICES.map(async (slug) => JSON.parse(await readFile(join(content, `${slug}.json`), 'utf8'))),
  );
  const options = { ...(await prettier.resolveConfig(join(root, 'index.html'))), parser: 'html' };
  return Promise.all(
    all.map(async (s) => ({
      file: join(root, 'sluzby', s.slug, 'index.html'),
      html: lf(await prettier.format(renderPage(layout, s, all), { ...options, endOfLine: 'lf' })),
    })),
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  const stale = [];
  for (const { file, html } of await buildAll()) {
    const current = await readFile(file, 'utf8').catch(() => '');
    if (lf(current) === html) continue;
    if (check) stale.push(file);
    else await writeFile(file, html);
  }
  if (stale.length) {
    console.error(`Out of date, run npm run build:sluzby:\n  ${stale.join('\n  ')}`);
    process.exit(1);
  }
  console.log(check ? 'Service pages match content/sluzby.' : 'Service pages built.');
}
