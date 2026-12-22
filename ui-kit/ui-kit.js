// Reads the real computed type styles from each sample and prints them next to it,
// so the reference always matches styles.css.

const TOKENS = {
  'rgb(14, 84, 174)': '--blue',
  'rgb(10, 75, 159)': '--blue-title',
  'rgb(169, 92, 145)': '--pink',
  'rgb(171, 75, 140)': '--pink-line',
  'rgb(64, 64, 64)': '--card-text',
  'rgb(255, 255, 255)': 'белый',
  'rgb(0, 0, 0)': 'чёрный',
};

const round = (n, d = 2) => String(Math.round(n * 10 ** d) / 10 ** d);
const rootPx = () => parseFloat(getComputedStyle(document.documentElement).fontSize);

function colorName(c) {
  if (TOKENS[c]) return TOKENS[c];
  const m = c.match(/rgba\((\d+), (\d+), (\d+), ([\d.]+)\)/);
  if (m) return `${m[1] === '0' ? 'чёрный' : m[1] === '255' ? 'белый' : 'rgb'} · ${m[4]}`;
  return c;
}

function target(row) {
  const pick = row.dataset.pick;
  return pick ? row.querySelector(pick) : row.querySelector('.kit__sample > *');
}

function describe(row) {
  const el = target(row);
  const s = getComputedStyle(el);
  const px = parseFloat(s.fontSize);
  const inPopup = row.closest('.kit__modal');
  const base = inPopup ? parseFloat(getComputedStyle(inPopup).fontSize) : rootPx();
  const unit = inPopup ? 'em' : 'rem';
  const lh = s.lineHeight === 'normal' ? 'normal' : round(parseFloat(s.lineHeight) / px);
  const ls = s.letterSpacing === 'normal' ? '0' : `${round(parseFloat(s.letterSpacing) / px)}em`;
  const cls = [...el.classList].map((c) => `.${c}`).join('') || row.dataset.pick;
  return { px, size: `${round(px / base, 4)}${unit}`, unit, s, lh, ls, cls };
}

function render() {
  document.querySelector('[data-vw]').textContent = `${innerWidth} px`;
  document.querySelector('[data-rem]').textContent = `${round(rootPx())} px`;

  const scale = new Map();
  for (const row of document.querySelectorAll('.kit__row')) {
    let meta = row.querySelector('.kit__meta');
    if (!meta) {
      meta = document.createElement('div');
      meta.className = 'kit__meta';
      row.append(meta);
    }
    // Shapes without text (data-shape): size and corners instead of type styles
    if ('shape' in row.dataset) {
      const el = target(row);
      const s = getComputedStyle(el);
      meta.innerHTML = `
        <span class="kit__meta-name">${row.dataset.spec}</span>
        <span class="kit__meta-size">${round(parseFloat(s.width) / rootPx(), 1)}rem · ${el.offsetWidth} × ${el.offsetHeight} px</span>
        <dl>
          <dt>Класс</dt><dd><code>.${el.classList[0]}</code></dd>
          <dt>Углы</dt><dd>${round(parseFloat(s.borderRadius), 1)} px</dd>
          <dt>Фон</dt><dd><i class="kit__swatch" style="background:${s.backgroundColor}"></i>${colorName(s.backgroundColor)}</dd>
          <dt>Где</dt><dd>${row.dataset.where}</dd>
        </dl>`;
      continue;
    }
    const d = describe(row);
    meta.innerHTML = `
      <span class="kit__meta-name">${row.dataset.spec}</span>
      <span class="kit__meta-size">${d.size} · ${round(d.px, 1)} px</span>
      <dl>
        <dt>Класс</dt><dd><code>${d.cls}</code></dd>
        <dt>Вес</dt><dd>${d.s.fontWeight}</dd>
        <dt>Интервал</dt><dd>${d.lh}</dd>
        <dt>Трекинг</dt><dd>${d.ls}${d.s.textTransform === 'uppercase' ? ' · капс' : ''}</dd>
        <dt>Цвет</dt><dd><i class="kit__swatch" style="background:${d.s.color}"></i>${colorName(d.s.color)}</dd>
        <dt>Где</dt><dd>${row.dataset.where}</dd>
      </dl>`;
    if (d.unit === 'rem') {
      const entry = scale.get(d.size) ?? { px: d.px, names: [] };
      entry.names.push(row.dataset.spec);
      scale.set(d.size, entry);
    }
  }

  const box = document.querySelector('[data-scale]');
  box.innerHTML = [...scale.entries()]
    .sort((a, b) => b[1].px - a[1].px)
    .map(
      ([size, { px, names }]) => `
      <div class="kit__step">
        <b>${size}</b>
        <span class="kit__muted">${round(px, 1)} px</span>
        <span class="kit__step-aa" style="font-size:${px}px">Aa Úsmev
          <small>${names.join(', ')} (${names.length})</small></span>
      </div>`,
    )
    .join('');
}

function renderProposal() {
  const root = rootPx();
  const vars = getComputedStyle(document.documentElement);
  for (const t of document.querySelectorAll('.kit__token')) {
    const rem = parseFloat(vars.getPropertyValue(t.dataset.token));
    t.querySelector('.kit__token-size').innerHTML =
      `<b>${rem}rem</b><br>${round(rem * root, 1)} px · Figma ${rem * 16}`;
    t.querySelector('.kit__token-aa').style.fontSize = `${rem * root}px`;
  }
}

function renderAll() {
  render();
  renderProposal();
}

document.fonts.ready.then(renderAll);
addEventListener('resize', renderAll);
