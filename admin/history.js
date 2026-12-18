import { createCombobox } from './combobox.js';

function add(parent, tag, text, cls) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (cls) node.className = cls;
  parent.append(node);
  return node;
}

// Support an optional bold lead in a bullet. Never interpret HTML from a note.
function showDocument(article, release) {
  const { version, date, lines } = release;
  article.replaceChildren();
  add(article, 'h2', 'Zmeny na webe Zircon', 'mail__title');
  add(article, 'p', version + ' · ' + date, 'mail__hint');
  let list;
  for (const line of lines) {
    if (line.startsWith('## ')) {
      add(article, 'h3', line.slice(3));
      list = add(article, 'ul');
    } else if (list && line.startsWith('- ')) {
      const item = add(list, 'li');
      const text = line.slice(2);
      const lead = text.match(/^\*\*([^*]+)\*\*/);
      if (lead) add(item, 'strong', lead[1]);
      item.append(text.slice(lead ? lead[0].length : 0));
    }
  }
}

export function renderHistory(panel, notes) {
  panel.replaceChildren();
  if (!notes.length) {
    panel.textContent = 'Zatiaľ nebola vydaná žiadna verzia.';
    return;
  }
  const releases = notes.map((markdown) => {
    const [header, ...lines] = markdown.split('\n');
    const [version, date] = header.slice(2).split(' — ');
    return { version, date, lines, markdown };
  });
  const tools = add(panel, 'div', null, 'history-tools');
  const label = add(tools, 'label', 'Verzia');
  const picker = createCombobox({ label: 'Verzia', values: releases.map((r) => r.version) });
  picker.button.id = panel.id + '-version';
  label.htmlFor = picker.button.id;
  tools.append(picker.el);
  const link = add(tools, 'a', null, 'btn btn--ghost');
  add(link, 'i').dataset.lucide = 'download';
  link.append('Stiahnuť');
  const article = add(panel, 'article', null, 'mail history-note');
  article.setAttribute('aria-live', 'polite');
  function select() {
    const release = releases.find((r) => r.version === picker.value);
    link.download = release.version + '.md';
    link.title = 'Stiahnuť ' + link.download;
    link.href = 'data:text/markdown;charset=utf-8,' + encodeURIComponent(release.markdown);
    showDocument(article, release);
  }
  picker.button.addEventListener('input', select);
  select();
  lucide.createIcons({ root: tools });
}
