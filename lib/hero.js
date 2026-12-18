// Texts of the home page hero: the pink eyebrow above the title and 1–5 title phrases that take
// turns (hero-title.js). Limits keep the title within two or three lines beside the photo.
// Phrases left empty in the admin are dropped.
export const MAX_PHRASES = 5;
export const MAX_PHRASE = 45;
export const MAX_EYEBROW = 40;

const clean = (value) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '');

export function normalizeHero(input) {
  if (!input || typeof input !== 'object' || !Array.isArray(input.phrases)) {
    throw new Error('Neplatné údaje: očakávajú sa nadpisy');
  }
  const eyebrow = clean(input.eyebrow);
  if (!eyebrow) throw new Error('Chýba podpis nad nadpisom');
  if (eyebrow.length > MAX_EYEBROW) throw new Error(`Podpis je dlhší ako ${MAX_EYEBROW} znakov`);
  const phrases = input.phrases.map(clean).filter(Boolean);
  if (!phrases.length) throw new Error('Zadajte aspoň jeden nadpis');
  if (phrases.length > MAX_PHRASES) throw new Error(`Najviac ${MAX_PHRASES} nadpisov`);
  phrases.forEach((p, i) => {
    if (p.length > MAX_PHRASE) throw new Error(`Nadpis ${i + 1} je dlhší ako ${MAX_PHRASE} znakov`);
  });
  return { eyebrow, phrases, updatedAt: new Date().toISOString() };
}
