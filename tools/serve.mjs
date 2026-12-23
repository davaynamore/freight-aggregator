// Serves the app and the dashboard data to this computer, or with --lan to a
// tablet on the same network. Nothing else from the folder is given out.
// Usage: node tools/serve.mjs [--lan] [port]
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { networkInterfaces } from 'node:os';
import { extname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ALLOWED = /^(index|dashboard|evidence|services)\.html$|^favicon\.svg$|^css\/[\w-]+\.css$|^js\/([\w-]+\/)*[\w-]+\.js$|^stats\/transeu\/dashboard\.json$/;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };

export function allowedPath(url) {
  let path;
  try {
    path = decodeURIComponent(url.split(/[?#]/)[0]).slice(1) || 'index.html';
  } catch {
    return null;
  }
  return ALLOWED.test(path) ? path : null;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const lan = process.argv.includes('--lan');
  const port = Number(process.argv.find((a) => /^\d+$/.test(a))) || 8080;
  const root = fileURLToPath(new URL('../', import.meta.url));
  createServer(async (req, res) => {
    const path = allowedPath(req.url);
    try {
      if (!path) throw new Error('not allowed');
      const body = await readFile(root + path);
      res.writeHead(200, { 'Content-Type': `${TYPES[extname(path)]}; charset=utf-8`, 'Cache-Control': 'no-store' });
      res.end(body);
    } catch {
      res.writeHead(404).end('Not found');
    }
  }).listen(port, lan ? '0.0.0.0' : '127.0.0.1', () => {
    const hosts = lan ? Object.values(networkInterfaces()).flat().filter((i) => i.family === 'IPv4' && !i.internal).map((i) => i.address) : ['127.0.0.1'];
    for (const host of hosts) console.log(`http://${host}:${port}/dashboard.html`);
    if (lan) console.log('Открыто для всех в этой сети. Остановить: Ctrl+C.');
  });
}
