import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export function readReleases(dir = 'releases') {
  const files = readdirSync(dir).filter((f) => f.endsWith('.md') && f !== 'README.md');
  return files
    .sort((a, b) => b.localeCompare(a, 'en', { numeric: true }))
    .map((file) => {
      const text = readFileSync(join(dir, file), 'utf8').replaceAll('\r\n', '\n');
      validateRelease(file, text);
      return text;
    });
}
export function validateRelease(file, text) {
  const [heading, ...lines] = text.trim().split('\n').filter(Boolean);
  const version = file.slice(0, -3);
  if (
    !/^v\d+\.\d+\.\d+$/.test(version) ||
    !heading?.startsWith('# ' + version + ' — ') ||
    !/^# v[\d.]+ — \d{1,2}\. \d{1,2}\. \d{4}$/.test(heading) ||
    !lines.length ||
    !lines[0].startsWith('## ') ||
    lines.some(
      (line, i) => !/^(-|##) \S/.test(line) || (line.startsWith('## ') && !lines[i + 1]?.startsWith('- ')),
    )
  )
    throw new Error('Invalid release: ' + file);
}
