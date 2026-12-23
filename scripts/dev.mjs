// Local dev server: static files + the /api functions, no Vercel CLI needed.
//   ADMIN_PASSWORD=secret npm run dev   →  http://localhost:3000  and  /admin/
// Without BLOB_READ_WRITE_TOKEN the price list is stored in data/prices.local.json.
import { createServer } from 'node:http';
import { readFile, realpath, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { loadJson } from '../lib/json-store.js';
import { fillEmail } from '../lib/public.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
process.chdir(root);
const port = Number(process.env.PORT) || 3000;
process.env.ADMIN_PASSWORD ??= 'admin';

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
};

async function handleApi(req, res, url) {
  const name = url.pathname.slice(5).replace(/[^a-z0-9-]/gi, '');
  let mod;
  try {
    mod = await import(pathToFileURL(join(root, 'api', `${name}.js`)).href);
  } catch {
    res.writeHead(404).end('Not found');
    return;
  }
  const handler = mod[req.method];
  if (!handler) {
    res.writeHead(405).end('Method not allowed');
    return;
  }
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const body = ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks);
  const response = await handler(new Request(url, { method: req.method, headers: req.headers, body }));
  res.writeHead(response.status, Object.fromEntries(response.headers));
  res.end(Buffer.from(await response.arrayBuffer()));
}

async function handleStatic(res, url) {
  let path = normalize(join(root, decodeURIComponent(url.pathname)));
  if (!path.startsWith(root)) {
    res.writeHead(403).end();
    return;
  }
  try {
    if ((await stat(path)).isDirectory()) path = join(path, 'index.html');
    path = await realpath(path);
    if (!path.startsWith(root) || /[\\/]releases([\\/]|$)/i.test(path) || /\.md$/i.test(path)) {
      res.writeHead(404).end('Not found');
      return;
    }
    let data = await readFile(path);
    // Same as the build: the e-mail in the pages comes from the settings
    if (extname(path) === '.html' && data.includes('{{email}}')) {
      data = fillEmail(data.toString('utf8'), (await loadJson('contacts')).email);
    }
    res.writeHead(200, { 'content-type': types[extname(path)] || 'application/octet-stream' }).end(data);
  } catch {
    res.writeHead(404).end('Not found');
  }
}

createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${port}`);
  try {
    if (url.pathname.startsWith('/api/')) await handleApi(req, res, url);
    else await handleStatic(res, url);
  } catch (err) {
    console.error(err);
    res.writeHead(500).end('Server error');
  }
}).listen(port, () =>
  console.log(
    `http://localhost:${port}  (admin: /admin/, password: ${process.env.ADMIN_PASSWORD === 'admin' ? 'admin' : '***'})`,
  ),
);
