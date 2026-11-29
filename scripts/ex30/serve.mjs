// A static server for looking at the model while working on it: the repository at /, this folder at /_s/.
//   node scripts/ex30/serve.mjs      (from the repository's root; port 8123)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = process.cwd(), HERE = path.dirname(fileURLToPath(import.meta.url));
const MIME = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.css': 'text/css' };
http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  const f = u.startsWith('/_s/') ? path.join(HERE, u.slice(4)) : path.join(ROOT, u);
  if (!f.startsWith(ROOT) && !f.startsWith(HERE)) { res.writeHead(403); res.end(); return; }
  fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); res.end('no ' + u); return; } res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(d); });
}).listen(8123, () => console.log('up on 8123'));
