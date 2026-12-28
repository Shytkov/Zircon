import { renderHistory } from './history.js';
import { createHoursEditor } from './hours.js';
import { createVacationEditor } from './vacation.js';
import { createCombobox } from './combobox.js';
import { setInvalid } from './invalid.js';

const $ = (sel, el = document) => el.querySelector(sel);
const KEY = 'zircon-admin-password';

const els = {
  login: $('#login'),
  loginForm: $('#login-form'),
  password: $('#password'),
  loginError: $('#login-error'),
  editor: $('#editor'),
  categories: $('#categories'),
  note: $('#note'),
  save: $('#save'),
  status: $('#status'),
  view: $('#view'),
  tabs: [...document.querySelectorAll('[role="tab"]')],
  mailTo: $('#mail-to'),
  sectionTitle: $('#section-title'),
  reviews: $('#reviews'),
  contacts: $('#panel-contacts'),
  hoursCard: $('#hours-card'),
  vacationCard: $('#vacation-card'),
  heroEyebrow: $('#hero-eyebrow'),
  heroPhrases: $('#hero-phrases'),
  addPhrase: $('#add-phrase'),
};
const tplCategory = $('#tpl-category');
const tplItem = $('#tpl-item');
const tplReview = $('#tpl-review');
const tplPhrase = $('#tpl-phrase');

let password = sessionStorage.getItem(KEY) || '';

// Sections, each with its own data, save state and status line. The bar shows the active tab;
// a tab may hold several sections (Kontakty = contacts, opening hours and vacation), saved together.
const hoursEditor = createHoursEditor($('#hours'));
const vacationEditor = createVacationEditor(els.vacationCard);
const sections = {
  releases: {
    panel: $('#panel-releases'),
    url: '/api/releases',
    adminOnly: true,
    render: (notes) => {
      const version = notes[0]?.split(' ')[1]?.slice(1) || '';
      $('#version-number').textContent = version || '—';
      $('.side__version').setAttribute('aria-label', ('História zmien ' + version).trim());
      renderHistory($('#panel-releases'), notes);
    },
  },
  hero: {
    url: '/api/hero',
    viewHref: '/',
    panel: $('#panel-hero'),
    render: (data) => renderHero(data),
    collect: () => collectHero(),
    validate: () => validateHero(),
  },
  prices: {
    url: '/api/prices',
    viewHref: '/cennik/',
    panel: $('#panel-prices'),
    render: (data) => render(data),
    collect: () => collect(),
    validate: () => validate(),
  },
  hours: {
    url: '/api/hours',
    viewHref: '/#kontakt',
    tab: 'contacts', // a card inside the Kontakty panel
    panel: els.hoursCard,
    render: (data) => hoursEditor.render(data),
    collect: () => hoursEditor.collect(),
    validate: () => hoursEditor.validate(),
  },
  vacation: {
    url: '/api/vacation',
    tab: 'contacts',
    panel: els.vacationCard,
    ...vacationEditor,
  },
  contacts: {
    url: '/api/contacts',
    viewHref: '/#kontakt',
    panel: $('#panel-contacts'),
    render: (data) => renderContacts(data),
    collect: () => collectContacts(),
    validate: () => validateContacts(),
  },
  mail: {
    url: '/api/mail-settings',
    viewHref: '/#kontakt',
    panel: $('#panel-mail'),
    adminOnly: true, // the address is not public: read it with the password too
    render: (data) => {
      els.mailTo.value = data?.to || '';
      setInvalid(els.mailTo, false);
    },
    collect: () => ({ to: els.mailTo.value.trim() }),
    validate: () => {
      const bad = Boolean(els.mailTo.value.trim()) && !els.mailTo.checkValidity();
      setInvalid(els.mailTo, bad);
      return bad ? els.mailTo : null;
    },
  },
  reviews: {
    url: '/api/reviews',
    viewHref: '/#recenzie',
    panel: $('#panel-reviews'),
    render: (data) => renderReviews(data),
    collect: () => collectReviews(),
    validate: () => validateReviews(),
  },
};
// Tab ↔ address hash, so a reload keeps the tab. #hodiny (the old hours tab) opens Kontakty
// at the hours card.
const HASHES = {
  releases: '#zmeny',
  hero: '',
  prices: '#cennik',
  hours: '#hodiny',
  contacts: '#kontakty',
  mail: '#formular',
  reviews: '#recenzie',
};
for (const [name, s] of Object.entries(sections))
  Object.assign(s, { tab: s.tab || name, dirty: false, saving: false, status: { text: '', cls: '', at: 0 } });
let active = 'hero';
const anyDirty = () => Object.values(sections).some((s) => s.dirty);
// Names of the sections on a tab.
const tabSections = (tab) => Object.keys(sections).filter((name) => sections[name].tab === tab);

// ---------- API ----------
async function api(path, options = {}) {
  const res = await fetch(path, {
    ...options,
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${password}`,
      ...(options.headers || {}),
    },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const err = new Error(body.error || `HTTP ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return res.status === 204 ? null : res.json();
}

// ---------- login ----------
async function tryLogin(pw) {
  password = pw;
  await api('/api/auth', { method: 'POST' });
  sessionStorage.setItem(KEY, pw);
  els.login.hidden = true;
  els.editor.hidden = false;
  showSection(active); // now that it has a size, scroll the chosen section into view
  await Promise.all(Object.keys(sections).map(load));
}

els.loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  els.loginError.textContent = '';
  try {
    await tryLogin(els.password.value);
  } catch (err) {
    els.loginError.textContent = err.status === 401 ? 'Nesprávne heslo' : err.message;
  }
});

$('#logout').addEventListener('click', () => {
  if (anyDirty() && !confirm('Máte neuložené zmeny. Naozaj sa odhlásiť?')) return;
  for (const s of Object.values(sections)) s.dirty = false;
  sessionStorage.removeItem(KEY);
  location.reload();
});

// ---------- render ----------
// With several sections on a tab: an error wins, then unsaved changes, then the latest status.
function updateBar() {
  const group = tabSections(active).map((name) => sections[name]);
  const shown =
    group.find((s) => s.status.cls === 'err') ||
    group.find((s) => s.dirty) ||
    group.reduce((a, b) => (b.status.at > a.status.at ? b : a));
  els.status.textContent = shown.status.text;
  els.status.className = `status ${shown.status.cls}`;
  els.save.disabled = !group.some((s) => s.dirty) || group.some((s) => s.saving);
  els.save.hidden = els.view.hidden = active === 'releases';
  if (!els.view.hidden) els.view.href = sections[active].viewHref;
  els.sectionTitle.textContent =
    active === 'releases'
      ? 'História zmien'
      : $(
          'span',
          els.tabs.find((t) => t.dataset.section === active),
        ).textContent;
}

function setStatus(name, text, cls = '', at = Date.now()) {
  sections[name].status = { text, cls, at };
  if (sections[name].tab === active) updateBar();
}

function markDirty(name) {
  sections[name].dirty = true;
  setStatus(name, 'Neuložené zmeny', 'dirty');
}

// ---------- section tabs in the sidebar (ARIA tabs: click, ↑/↓ or ←/→) ----------
function showSection(name, focus = false) {
  active = sections[name].tab;
  if (active === 'releases') $('.side__version').setAttribute('aria-current', 'page');
  else $('.side__version').removeAttribute('aria-current');
  for (const tab of els.tabs) {
    const on = tab.dataset.section === active;
    tab.setAttribute('aria-selected', String(on));
    tab.tabIndex = on || (active === 'releases' && tab === els.tabs[0]) ? 0 : -1;
    if (on && focus) tab.focus();
  }
  for (const [key, s] of Object.entries(sections)) if (s.tab === key) s.panel.hidden = key !== active;
  history.replaceState(null, '', location.pathname + HASHES[name]);
  updateBar();
  if (name !== active) sections[name].panel.scrollIntoView({ block: 'start' });
}

$('.side__version').addEventListener('click', (e) => {
  if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  showSection('releases');
  window.scrollTo(0, 0);
});
els.tabs.forEach((tab, i) => {
  tab.addEventListener('click', () => showSection(tab.dataset.section));
  tab.addEventListener('keydown', (e) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = els.tabs[(i + step + els.tabs.length) % els.tabs.length];
    showSection(next.dataset.section, true);
  });
});

function addItem(rowsEl, item = { name: '', price: '', price2: '', note: '' }, focus = false) {
  const row = tplItem.content.firstElementChild.cloneNode(true);
  for (const input of row.querySelectorAll('[data-field]')) input.value = item[input.dataset.field] || '';
  rowsEl.append(row);
  if (focus) row.querySelector('input').focus();
  return row;
}

function addCategory(cat = { title: '', items: [] }, focus = false) {
  const section = tplCategory.content.firstElementChild.cloneNode(true);
  $('.cat__title', section).value = cat.title || '';
  const rows = $('.rows', section);
  (cat.items.length ? cat.items : [undefined]).forEach((it) => addItem(rows, it));
  els.categories.append(section);
  if (focus) $('.cat__title', section).focus();
  return section;
}

function updateMoveButtons() {
  const groups = [els.categories, ...els.categories.querySelectorAll('.rows')];
  for (const parent of groups) {
    const kids = [...parent.children].filter((c) => !c.classList.contains('row--head'));
    kids.forEach((kid, i) => {
      const tools = kid.querySelector(':scope > .tools, :scope > .cat__head > .tools');
      tools.querySelector('[data-act="up"]').disabled = i === 0;
      tools.querySelector('[data-act="down"]').disabled = i === kids.length - 1;
    });
  }
}

function render(data) {
  els.categories.replaceChildren();
  data.categories.forEach((c) => addCategory(c));
  els.note.value = data.note || '';
  updateMoveButtons();
}

function collect() {
  return {
    note: els.note.value,
    categories: [...els.categories.querySelectorAll('.cat')].map((section) => ({
      title: $('.cat__title', section).value,
      items: [...section.querySelectorAll('.row:not(.row--head)')]
        .map((row) =>
          Object.fromEntries(
            [...row.querySelectorAll('[data-field]')].map((i) => [i.dataset.field, i.value]),
          ),
        )
        .filter((it) => Object.values(it).some((v) => v.trim())),
    })),
  };
}

function validate() {
  let first = null;
  for (const input of els.categories.querySelectorAll('input')) setInvalid(input, false);
  for (const section of els.categories.querySelectorAll('.cat')) {
    const title = $('.cat__title', section);
    if (!title.value.trim()) {
      setInvalid(title, true);
      first ??= title;
    }
    for (const row of section.querySelectorAll('.row:not(.row--head)')) {
      const [name, ...rest] = row.querySelectorAll('[data-field]');
      if (!name.value.trim() && rest.some((i) => i.value.trim())) {
        setInvalid(name, true);
        first ??= name;
      }
    }
  }
  return first;
}

// ---------- reviews ----------
// Stars and the month the review was written, both optional; the home page shows them like Google.
const NO_RATING = 'Bez hodnotenia';
const NO_DATE = 'Bez dátumu';
const RATINGS = [5, 4, 3, 2, 1];
const ratingLabel = (n) => `${n} ${'★'.repeat(n)}`;
const MONTH_NAMES = [
  'január',
  'február',
  'marec',
  'apríl',
  'máj',
  'jún',
  'júl',
  'august',
  'september',
  'október',
  'november',
  'december',
];
// Months from this one back to January 2010, newest first: { value: '2026-09', label: 'september 2026' }.
const reviewMonths = [];
for (let d = new Date(), i = 0; ; i++) {
  const month = new Date(d.getFullYear(), d.getMonth() - i, 1);
  if (month.getFullYear() < 2010) break;
  const m = month.getMonth();
  reviewMonths.push({
    value: `${month.getFullYear()}-${String(m + 1).padStart(2, '0')}`,
    label: `${MONTH_NAMES[m]} ${month.getFullYear()}`,
  });
}
const thisMonth = reviewMonths[0].value;
const reviewPickers = new WeakMap();

function addReview(review = { text: '', name: '', rating: 5, date: thisMonth }, focus = false) {
  const card = tplReview.content.firstElementChild.cloneNode(true);
  for (const field of card.querySelectorAll('[data-field]')) field.value = review[field.dataset.field] || '';
  const rating = createCombobox({ label: 'Hodnotenie', values: [NO_RATING, ...RATINGS.map(ratingLabel)] });
  rating.value = RATINGS.includes(review.rating) ? ratingLabel(review.rating) : NO_RATING;
  const date = createCombobox({
    label: 'Dátum',
    values: [NO_DATE, ...reviewMonths.map((m) => m.label)],
    pageSize: 12,
  });
  date.value = reviewMonths.find((m) => m.value === review.date)?.label ?? NO_DATE;
  $('[data-slot="rating"]', card).replaceWith(rating.el);
  $('[data-slot="date"]', card).replaceWith(date.el);
  reviewPickers.set(card, { rating, date });
  els.reviews.append(card);
  if (focus) $('textarea', card).focus();
  return card;
}

// Cards are numbered in the order the home page shows them.
function numberReviews() {
  [...els.reviews.children].forEach((card, i) => {
    $('.review__num', card).textContent = `Recenzia ${i + 1}`;
  });
}

function renderReviews(data) {
  els.reviews.replaceChildren();
  (data?.reviews || []).forEach((r) => addReview(r));
  numberReviews();
}

const collectReviews = () => ({
  reviews: [...els.reviews.children]
    .map((card) => {
      const { rating, date } = reviewPickers.get(card);
      const review = {
        text: $('[data-field="text"]', card).value,
        name: $('[data-field="name"]', card).value,
      };
      const stars = RATINGS.find((n) => ratingLabel(n) === rating.value);
      const month = reviewMonths.find((m) => m.label === date.value);
      if (stars) review.rating = stars;
      if (month) review.date = month.value;
      return review;
    })
    .filter((r) => r.text.trim() || r.name.trim()),
});

// A card with only the text or only the name is an error; a fully empty card is dropped on save.
function validateReviews() {
  let first = null;
  for (const card of els.reviews.children) {
    const fields = [...card.querySelectorAll('[data-field]')];
    const filled = fields.some((f) => f.value.trim());
    for (const f of fields) {
      const bad = filled && !f.value.trim();
      setInvalid(f, bad);
      if (bad) first ??= f;
    }
  }
  return first;
}

$('#add-review').addEventListener('click', () => {
  addReview(undefined, true);
  numberReviews();
  markDirty('reviews');
});

els.reviews.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-act="remove"]');
  if (!btn) return;
  const card = btn.closest('.review');
  if (!confirm(`Odstrániť ${$('.review__num', card).textContent.toLowerCase()}?`)) return;
  card.remove();
  numberReviews();
  markDirty('reviews');
});

// ---------- hero (home page eyebrow and rotating title, see lib/hero.js) ----------
const MAX_PHRASES = 5;

// "12 / 45" next to the field; red when 5 or fewer characters are left.
function updateCount(input) {
  const num = input.nextElementSibling;
  num.textContent = `${input.value.length} / ${input.maxLength}`;
  num.classList.toggle('count__num--near', input.value.length > input.maxLength - 5);
}

function addPhrase(text = '', focus = false) {
  const row = tplPhrase.content.firstElementChild.cloneNode(true);
  const input = $('input', row);
  input.value = text;
  els.heroPhrases.append(row);
  updateCount(input);
  if (focus) input.focus();
}

// Numbers, field names and which buttons work: the first can't go up, the last down,
// a single phrase can't be removed, a sixth can't be added.
function updatePhrases() {
  const rows = [...els.heroPhrases.children];
  rows.forEach((row, i) => {
    $('.phrase__num', row).textContent = `${i + 1}.`;
    $('input', row).setAttribute('aria-label', `Nadpis ${i + 1}`);
    $('[data-act="up"]', row).disabled = i === 0;
    $('[data-act="down"]', row).disabled = i === rows.length - 1;
    $('[data-act="remove"]', row).disabled = rows.length === 1;
  });
  els.addPhrase.disabled = rows.length >= MAX_PHRASES;
}

function renderHero(data) {
  els.heroEyebrow.value = data?.eyebrow || '';
  setInvalid(els.heroEyebrow, false);
  updateCount(els.heroEyebrow);
  els.heroPhrases.replaceChildren();
  const phrases = data?.phrases?.length ? data.phrases : [''];
  phrases.slice(0, MAX_PHRASES).forEach((text) => addPhrase(text));
  updatePhrases();
}

const phraseInputs = () => [...els.heroPhrases.querySelectorAll('input')];

const collectHero = () => ({
  eyebrow: els.heroEyebrow.value.trim(),
  phrases: phraseInputs()
    .map((input) => input.value.trim())
    .filter(Boolean),
});

// The eyebrow is required, and so is at least one phrase (empty extra rows are dropped on save).
function validateHero() {
  const eyebrowBad = !els.heroEyebrow.value.trim();
  setInvalid(els.heroEyebrow, eyebrowBad);
  const inputs = phraseInputs();
  const noPhrase = !inputs.some((input) => input.value.trim());
  inputs.forEach((input, i) => setInvalid(input, noPhrase && i === 0));
  if (eyebrowBad) return els.heroEyebrow;
  return noPhrase ? inputs[0] : null;
}

els.heroEyebrow.addEventListener('input', () => updateCount(els.heroEyebrow));
els.heroPhrases.addEventListener('input', (e) => updateCount(e.target));

els.addPhrase.addEventListener('click', () => {
  addPhrase('', true);
  updatePhrases();
  markDirty('hero');
});

els.heroPhrases.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-act]');
  if (!btn || btn.disabled) return;
  const row = btn.closest('.phrase');
  const act = btn.dataset.act;
  if (act === 'remove') {
    const text = $('input', row).value.trim();
    if (text && !confirm(`Odstrániť nadpis „${text}“?`)) return;
    row.remove();
  } else if (act === 'up') {
    row.previousElementSibling?.before(row);
  } else if (act === 'down') {
    row.nextElementSibling?.after(row);
  }
  updatePhrases();
  // Keep the keyboard on the moved row's button while it still works.
  if (btn.isConnected && !btn.disabled) btn.focus();
  markDirty('hero');
});

// ---------- contacts ----------
const contactFields = () => [...els.contacts.querySelectorAll('[data-field]')];

function renderContacts(data) {
  for (const input of contactFields()) {
    input.value = data?.[input.dataset.field] || '';
    setInvalid(input, false);
  }
  // What the server found behind the Google Maps link, so the owner sees it is the right place.
  $('#contacts-maps-place').textContent = data?.mapsCid
    ? `Miesto v Mapách Google: ${data.mapsName || 'nájdené'}`
    : '';
}

const collectContacts = () =>
  Object.fromEntries(contactFields().map((input) => [input.dataset.field, input.value.trim()]));

// The same rules as lib/contacts.js, so mistakes are marked before the server refuses them.
const CONTACT_RULES = {
  phone: (v) => /^(\+421|00421|0)?\d{9}$/.test(v.replace(/[\s/-]/g, '')),
  email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
  street: (v) => Boolean(v),
  zip: (v) => /^\d{5}$/.test(v.replace(/\s/g, '')),
  city: (v) => Boolean(v),
  facebook: (v) => !v || /^https:\/\/\S+$/.test(v),
  instagram: (v) => !v || /^https:\/\/\S+$/.test(v),
  maps: (v) => !v || /^https:\/\/\S+$/.test(v),
};

function validateContacts() {
  let first = null;
  for (const input of contactFields()) {
    const bad = !CONTACT_RULES[input.dataset.field](input.value.trim());
    setInvalid(input, bad);
    if (bad) first ??= input;
  }
  return first;
}

// ---------- load / save ----------
// Short, so the bar fits on one line: today only the time, otherwise only the date.
const savedText = (iso) => {
  const d = new Date(iso);
  const today = d.toDateString() === new Date().toDateString();
  return `Uložené ${today ? d.toLocaleTimeString('sk-SK', { hour: 'numeric', minute: '2-digit' }) : d.toLocaleDateString('sk-SK')}`;
};

async function load(name) {
  const s = sections[name];
  setStatus(name, 'Načítavam…');
  try {
    const data = await api(
      `${s.url}?fresh=${Date.now()}`,
      s.adminOnly ? {} : { headers: { authorization: '' } },
    );
    s.render(data);
    s.dirty = false;
    const savedAt = Date.parse(data.updatedAt) || 0;
    setStatus(name, savedAt ? savedText(data.updatedAt) : '', '', savedAt);
  } catch (err) {
    setStatus(name, `Chyba: ${err.message}`, 'err');
  }
}

// Saves every changed section of the active tab; nothing is sent while any of them has an error.
async function save() {
  const names = tabSections(active).filter((name) => sections[name].dirty);
  for (const name of names) {
    const invalid = sections[name].validate();
    if (invalid) {
      invalid.focus();
      setStatus(name, 'Opravte zvýraznené polia', 'err');
      return;
    }
  }
  for (const name of names) await saveSection(name);
}

async function saveSection(name) {
  const s = sections[name];
  s.saving = true;
  s.setDisabled?.(true);
  setStatus(name, 'Ukladám…');
  try {
    const saved = await api(s.url, { method: 'PUT', body: JSON.stringify(s.collect()) });
    s.render(saved);
    s.dirty = false;
    setStatus(name, savedText(saved.updatedAt));
  } catch (err) {
    if (err.status === 401) {
      alert('Relácia vypršala, prihláste sa znova.');
      sessionStorage.removeItem(KEY);
      location.reload();
      return;
    }
    setStatus(name, `Chyba: ${err.message}`, 'err');
  } finally {
    s.saving = false;
    s.setDisabled?.(false);
    if (s.tab === active) updateBar();
  }
}

// ---------- events ----------
els.save.addEventListener('click', save);
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 's' && !els.editor.hidden) {
    e.preventDefault();
    if (!els.save.disabled) save();
  }
});
for (const [name, s] of Object.entries(sections)) {
  if (name === 'releases') continue;
  s.panel.addEventListener('input', (e) => {
    // Nested cards manage their own changes and validation.
    if (name === 'contacts' && (els.hoursCard.contains(e.target) || els.vacationCard.contains(e.target)))
      return;
    if (name !== 'hours' && name !== 'vacation') setInvalid(e.target, false);
    markDirty(name);
  });
}

$('#add-category').addEventListener('click', () => {
  addCategory(undefined, true);
  updateMoveButtons();
  markDirty('prices');
});

els.categories.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-act]');
  if (!btn) return;
  const act = btn.dataset.act;
  const section = btn.closest('.cat');
  if (act === 'add-item') {
    addItem($('.rows', section), undefined, true);
  } else {
    const target = btn.closest('.row') || section;
    if (act === 'remove') {
      const isCat = target === section;
      const label = isCat ? `kategóriu „${$('.cat__title', section).value || 'bez názvu'}“` : 'túto službu';
      if (!confirm(`Odstrániť ${label}?`)) return;
      target.remove();
    } else if (act === 'up') {
      const prev = target.previousElementSibling;
      if (prev && !prev.classList.contains('row--head')) prev.before(target);
    } else if (act === 'down') {
      target.nextElementSibling?.after(target);
    }
  }
  updateMoveButtons();
  markDirty('prices');
});

window.addEventListener('beforeunload', (e) => {
  if (anyDirty()) e.preventDefault();
});

// ---------- start ----------
lucide.createIcons({ inTemplates: true });
const sectionFromHash = () =>
  Object.keys(HASHES).find((name) => HASHES[name] && HASHES[name] === location.hash) || 'hero';
showSection(sectionFromHash());
window.addEventListener('hashchange', () => showSection(sectionFromHash()));
if (password) {
  tryLogin(password).catch(() => {
    sessionStorage.removeItem(KEY);
    password = '';
  });
}
