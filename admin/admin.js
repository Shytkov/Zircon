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
};
const tplCategory = $('#tpl-category');
const tplItem = $('#tpl-item');

let password = sessionStorage.getItem(KEY) || '';
let dirty = false;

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
  await load();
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
  if (dirty && !confirm('Máte neuložené zmeny. Naozaj sa odhlásiť?')) return;
  dirty = false;
  sessionStorage.removeItem(KEY);
  location.reload();
});

// ---------- render ----------
function setStatus(text, cls = '') {
  els.status.textContent = text;
  els.status.className = `status ${cls}`;
}

function markDirty() {
  dirty = true;
  els.save.disabled = false;
  setStatus('Neuložené zmeny', 'dirty');
}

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
  for (const input of els.categories.querySelectorAll('input')) input.classList.remove('invalid');
  for (const section of els.categories.querySelectorAll('.cat')) {
    const title = $('.cat__title', section);
    if (!title.value.trim()) {
      title.classList.add('invalid');
      first ??= title;
    }
    for (const row of section.querySelectorAll('.row:not(.row--head)')) {
      const [name, ...rest] = row.querySelectorAll('[data-field]');
      if (!name.value.trim() && rest.some((i) => i.value.trim())) {
        name.classList.add('invalid');
        first ??= name;
      }
    }
  }
  if (first) {
    first.focus();
    setStatus('Vyplňte zvýraznené polia', 'err');
  }
  return !first;
}

// ---------- load / save ----------
async function load() {
  setStatus('Načítavam…');
  const data = await api(`/api/prices?fresh=${Date.now()}`, { headers: { authorization: '' } });
  render(data);
  dirty = false;
  els.save.disabled = true;
  setStatus(data.updatedAt ? `Uložené ${new Date(data.updatedAt).toLocaleString('sk-SK')}` : '');
}

async function save() {
  if (!validate()) return;
  els.save.disabled = true;
  setStatus('Ukladám…');
  try {
    const saved = await api('/api/prices', { method: 'PUT', body: JSON.stringify(collect()) });
    render(saved);
    dirty = false;
    setStatus(`Uložené ${new Date(saved.updatedAt).toLocaleTimeString('sk-SK')}`);
  } catch (err) {
    els.save.disabled = false;
    if (err.status === 401) {
      alert('Relácia vypršala, prihláste sa znova.');
      sessionStorage.removeItem(KEY);
      location.reload();
      return;
    }
    setStatus(`Chyba: ${err.message}`, 'err');
  }
}

// ---------- events ----------
els.save.addEventListener('click', save);
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 's' && !els.editor.hidden) {
    e.preventDefault();
    if (dirty) save();
  }
});
els.editor.addEventListener('input', (e) => {
  e.target.classList.remove('invalid');
  markDirty();
});

$('#add-category').addEventListener('click', () => {
  addCategory(undefined, true);
  updateMoveButtons();
  markDirty();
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
  markDirty();
});

window.addEventListener('beforeunload', (e) => {
  if (dirty) e.preventDefault();
});

// ---------- start ----------
lucide.createIcons({ inTemplates: true });
if (password) {
  tryLogin(password).catch(() => {
    sessionStorage.removeItem(KEY);
    password = '';
  });
}
