import { jsonDocumentApi } from '../lib/json-store.js';
import { normalizeReviews } from '../lib/reviews.js';

// Patient reviews: the home page carousel reads them here (GET), the admin replaces them (PUT).
export const { GET, PUT } = jsonDocumentApi('reviews', normalizeReviews, { maxBytes: 50_000 });
