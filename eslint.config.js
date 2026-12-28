import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['node_modules/**', '.vercel/**', '.claude/**', 'test-results/**', 'playwright-report/**'] },
  js.configs.recommended,
  {
    // Scripts loaded by the pages with a plain <script> tag
    files: [
      'modal.js',
      'nav.js',
      'cookie-consent.js',
      'pricing.js',
      'hours.js',
      'reviews.js',
      'contacts.js',
      'reveal.js',
      'hero-title.js',
      'cursor-glow.js',
      'ui-kit/ui-kit.js',
    ],
    languageOptions: {
      sourceType: 'script',
      globals: { ...globals.browser, lucide: 'readonly' },
    },
  },
  {
    // Admin page scripts: ES modules (<script type="module">)
    files: ['admin/**/*.js', 'ui-kit/admin.js'],
    languageOptions: {
      sourceType: 'module',
      globals: { ...globals.browser, lucide: 'readonly' },
    },
  },
  {
    // Vercel functions, dev server, tests, configs
    files: ['api/**/*.js', 'lib/**/*.{js,mjs}', 'scripts/**/*.mjs', 'tests/**/*.js', '*.config.js'],
    languageOptions: { sourceType: 'module', globals: { ...globals.node } },
  },
];
