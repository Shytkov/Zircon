// Patient reviews for the carousel on the home page: a list of { text, name, rating?, date? }, in the
// order shown. rating is 1–5 stars, date the month it was written ("2026-09"); both may be left out.
// Rows left completely empty in the admin are dropped; a half-filled row is an error.
export const MAX_REVIEWS = 30;
export const MAX_TEXT = 600;
export const MAX_NAME = 80;

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;
const clean = (value) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '');

export function normalizeReviews(input) {
  if (!input || typeof input !== 'object' || !Array.isArray(input.reviews)) {
    throw new Error('Neplatné recenzie: očakáva sa zoznam');
  }
  const reviews = input.reviews
    .map((r, i) => {
      if (!r || typeof r !== 'object') throw new Error(`Recenzia ${i + 1}: neplatný údaj`);
      return { text: clean(r.text), name: clean(r.name), rating: r.rating, date: r.date, n: i + 1 };
    })
    .filter((r) => r.text || r.name)
    .map(({ text, name, rating, date, n }) => {
      if (!text) throw new Error(`Recenzia ${n}: chýba text`);
      if (!name) throw new Error(`Recenzia ${n}: chýba meno`);
      if (text.length > MAX_TEXT) throw new Error(`Recenzia ${n}: text je dlhší ako ${MAX_TEXT} znakov`);
      if (name.length > MAX_NAME) throw new Error(`Recenzia ${n}: meno je dlhšie ako ${MAX_NAME} znakov`);
      const review = { text, name };
      if (rating !== undefined && rating !== null && rating !== '') {
        if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
          throw new Error(`Recenzia ${n}: hodnotenie musí byť 1 až 5`);
        }
        review.rating = rating;
      }
      if (date !== undefined && date !== null && date !== '') {
        if (typeof date !== 'string' || !MONTH.test(date)) throw new Error(`Recenzia ${n}: neplatný dátum`);
        review.date = date;
      }
      return review;
    });
  if (reviews.length > MAX_REVIEWS) throw new Error(`Najviac ${MAX_REVIEWS} recenzií`);
  return { reviews, updatedAt: new Date().toISOString() };
}
