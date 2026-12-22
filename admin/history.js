import { createCombobox } from './combobox.js';

function add(parent, tag, text, cls) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (cls) node.className = cls;
  parent.append(node);
  return node;
}

// Support an optional bold lead in a bullet. Never interpret HTML from a note.
function appendRelease(article, release) {
  const { version, date, lines } = release;
  add(article, 'p', version + ' · ' + date, 'panel__hint');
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
  const groups = new Map();
  for (const markdown of notes) {
    const [header, ...lines] = markdown.split('\n');
    const [version, date] = header.slice(2).split(' — ');
    const group = version.slice(0, version.lastIndexOf('.'));
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group).push({ version, date, lines, markdown });
  }
  const tools = add(panel, 'div', null, 'history-tools');
  const label = add(tools, 'label', 'Verzia');
  const picker = createCombobox({ label: 'Verzia', values: [...groups.keys()] });
  picker.button.id = panel.id + '-version';
  label.htmlFor = picker.button.id;
  tools.append(picker.el);
  const link = add(tools, 'a', null, 'btn btn--ghost');
  add(link, 'i').dataset.lucide = 'download';
  link.append('Stiahnuť');
  const article = add(panel, 'article', null, 'panel history-note');
  article.setAttribute('aria-live', 'polite');
  function select() {
    const releases = groups.get(picker.value);
    link.download = picker.value + '.md';
    link.title = 'Stiahnuť ' + link.download;
    const markdown = releases.map((release) => release.markdown.trimEnd()).join('\n\n---\n\n') + '\n';
    link.href = 'data:text/markdown;charset=utf-8,' + encodeURIComponent(markdown);
    article.replaceChildren();
    add(article, 'h2', 'Zmeny na webe Zircon', 'panel__title');
    for (const release of releases) appendRelease(article, release);
  }
  picker.button.addEventListener('input', select);
  select();
  lucide.createIcons({ root: tools });
}
