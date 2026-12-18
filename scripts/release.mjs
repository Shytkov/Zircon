import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { readReleases, validateRelease } from '../lib/releases.js';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const [action, bump = 'patch'] = process.argv.slice(2);
const notes = readReleases();
if (action === 'check') process.exit(0);
if (!['plan', 'prepare'].includes(action) || !['major', 'minor', 'patch'].includes(bump))
  throw Error('Usage: npm run release -- plan|prepare [major|minor|patch]');
if (git('branch', '--show-current') !== 'main' || git('status', '--porcelain'))
  throw Error('Clean main required');
git('merge-base', '--is-ancestor', 'origin/main', 'main');
const previous = notes[0]?.split(' ')[1];
const tag = git('tag', '--merged', 'origin/main', '--list', 'v*', '--sort=-version:refname')
  .split('\n')
  .find((t) => /^v\d+\.\d+\.\d+$/.test(t));
if (previous !== tag)
  throw Error('Release history differs from published tags. Check for an unfinished release.');
const range = 'origin/main..main';
const commits = git('log', '--oneline', range);
if (!commits) {
  console.log('No changes');
  process.exit(0);
}
let version = 'v1.0.0';
if (previous) {
  const [a, b, c] = previous.slice(1).split('.').map(Number);
  version =
    'v' + (bump === 'major' ? [a + 1, 0, 0] : bump === 'minor' ? [a, b + 1, 0] : [a, b, c + 1]).join('.');
}
if (git('tag', '--list', version)) throw Error('Tag exists: ' + version);
const now = new Intl.DateTimeFormat('sk-SK', { timeZone: 'Europe/Bratislava' }).formatToParts(new Date());
const date = ['day', 'month', 'year'].map((key) => Number(now.find((p) => p.type === key).value)).join('. ');
const header = '# ' + version + ' — ' + date;
console.log(header + '\n' + commits + '\n' + git('diff', '--stat', range));
if (action === 'prepare') {
  const body = readFileSync(0, 'utf8').trim();
  const markdown = header + '\n\n' + body + '\n';
  const file = version + '.md';
  validateRelease(file, markdown);
  writeFileSync('releases/' + file, markdown, { flag: 'wx' });
}
