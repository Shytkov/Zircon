// Price list validation. Storage and auth live in json-store.js.
const LIMITS = { categories: 50, items: 200, text: 300 };

function text(value, field) {
  if (value == null) return '';
  if (typeof value !== 'string') throw new Error(`${field}: expected text`);
  const v = value.trim();
  if (v.length > LIMITS.text) throw new Error(`${field}: too long (max ${LIMITS.text})`);
  return v;
}

export function normalizePrices(input) {
  if (!input || typeof input !== 'object' || !Array.isArray(input.categories)) {
    throw new Error('Invalid price list');
  }
  if (input.categories.length > LIMITS.categories) throw new Error('Too many categories');
  return {
    note: text(input.note, 'note'),
    categories: input.categories.map((c, ci) => {
      if (!c || !Array.isArray(c.items)) throw new Error(`Category ${ci + 1}: invalid`);
      if (c.items.length > LIMITS.items) throw new Error(`Category ${ci + 1}: too many items`);
      const title = text(c.title, `Category ${ci + 1} title`);
      if (!title) throw new Error(`Category ${ci + 1}: title is empty`);
      return {
        title,
        items: c.items.map((it, ii) => {
          const where = `${title}, row ${ii + 1}`;
          const name = text(it?.name, `${where} name`);
          if (!name) throw new Error(`${where}: name is empty`);
          return {
            name,
            price: text(it?.price, `${where} price`),
            price2: text(it?.price2, `${where} price2`),
            note: text(it?.note, `${where} note`),
          };
        }),
      };
    }),
    updatedAt: new Date().toISOString(),
  };
}
