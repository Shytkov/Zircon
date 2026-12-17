// Patient reviews for the carousel on the home page: a list of { text, name }, in the order shown.
// Rows left completely empty in the admin are dropped; a half-filled row is an error.
export const MAX_REVIEWS = 30;
export const MAX_TEXT = 600;
export const MAX_NAME = 80;

const clean = (value) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '');

export function normalizeReviews(input) {
  if (!input || typeof input !== 'object' || !Array.isArray(input.reviews)) {
    throw new Error('Neplatné recenzie: očakáva sa zoznam');
  }
  const reviews = input.reviews
    .map((r, i) => {
      if (!r || typeof r !== 'object') throw new Error(`Recenzia ${i + 1}: neplatný údaj`);
      return { text: clean(r.text), name: clean(r.name), n: i + 1 };
    })
    .filter((r) => r.text || r.name)
    .map(({ text, name, n }) => {
      if (!text) throw new Error(`Recenzia ${n}: chýba text`);
      if (!name) throw new Error(`Recenzia ${n}: chýba meno`);
      if (text.length > MAX_TEXT) throw new Error(`Recenzia ${n}: text je dlhší ako ${MAX_TEXT} znakov`);
      if (name.length > MAX_NAME) throw new Error(`Recenzia ${n}: meno je dlhšie ako ${MAX_NAME} znakov`);
      return { text, name };
    });
  if (reviews.length > MAX_REVIEWS) throw new Error(`Najviac ${MAX_REVIEWS} recenzií`);
  return { reviews, updatedAt: new Date().toISOString() };
}
