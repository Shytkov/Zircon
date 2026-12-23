import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, posix } from 'node:path';
import { URL } from 'node:url';

export const SITE_URL = 'https://www.zircon-clinic.sk';
const IMAGE_URL = `${SITE_URL}/assets/hero.jpg`;

function pageFiles(out, dir) {
  const index = posix.join(dir, 'index.html');
  if (!existsSync(join(out, index))) return [];
  return [
    index,
    ...readdirSync(join(out, dir), { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .flatMap((entry) => pageFiles(out, posix.join(dir, entry.name))),
  ];
}

function clinicSchema(email) {
  const contacts = JSON.parse(
    readFileSync(new URL('../data/contacts.default.json', import.meta.url), 'utf8'),
  );
  return {
    '@context': 'https://schema.org',
    '@type': 'Dentist',
    '@id': `${SITE_URL}/#clinic`,
    name: 'Zircon',
    url: `${SITE_URL}/`,
    image: IMAGE_URL,
    telephone: contacts.phone,
    email,
    address: {
      '@type': 'PostalAddress',
      streetAddress: contacts.street,
      postalCode: contacts.zip,
      addressLocality: contacts.city,
      addressCountry: 'SK',
    },
    sameAs: [contacts.facebook, contacts.instagram],
  };
}

// The deployed HTML, canonical tags and XML sitemap all use the same production URL.
// Only public page directories are scanned; explicit noindex pages remain untouched.
export function writeSeo(out, publicFiles, { email }) {
  const files = [
    'index.html',
    ...publicFiles.filter((name) => !name.includes('.')).flatMap((name) => pageFiles(out, name)),
  ];
  const urls = [];
  for (const file of files) {
    const path = join(out, file);
    const html = readFileSync(path, 'utf8');
    const head = html.slice(0, html.indexOf('</head>'));
    if (/<meta\s+name="robots"\s+content="[^"]*\bnoindex\b/i.test(head)) continue;

    const title = head.match(/<title>([^<]+)<\/title>/)?.[1]?.replace(/"/g, '&quot;');
    const description = head.match(/<meta\s+name="description"\s+content="([^"]+)"/)?.[1];
    if (!title || !description) throw new Error(`Missing SEO title or description: ${file}`);

    const url = `${SITE_URL}/${file.replace(/index\.html$/, '')}`;
    const tags = [
      `<link rel="canonical" href="${url}" />`,
      '<meta property="og:type" content="website" />',
      '<meta property="og:locale" content="sk_SK" />',
      '<meta property="og:site_name" content="Zircon" />',
      `<meta property="og:url" content="${url}" />`,
      `<meta property="og:title" content="${title}" />`,
      `<meta property="og:description" content="${description}" />`,
      `<meta property="og:image" content="${IMAGE_URL}" />`,
      '<meta name="twitter:card" content="summary_large_image" />',
    ];
    if (file === 'index.html') {
      const schema = JSON.stringify(clinicSchema(email)).replace(/</g, '\\u003c');
      tags.push(`<script type="application/ld+json">${schema}</script>`);
    }
    writeFileSync(path, html.replace('</head>', `  ${tags.join('\n    ')}\n  </head>`));
    urls.push(url);
  }

  const entries = urls.sort().map((url) => `  <url><loc>${url}</loc></url>`);
  const sitemap = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries,
    '</urlset>',
    '',
  ].join('\n');
  writeFileSync(join(out, 'sitemap.xml'), sitemap);
  // Keep noindex pages crawlable so search engines can see their meta robots directive.
  writeFileSync(join(out, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`);
}
