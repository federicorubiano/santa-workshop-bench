const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const PORT = process.env.PORT || 8123;
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.ico': 'image/x-icon',
  '.wasm': 'application/wasm',
};

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (req.method === 'POST' && url.pathname === '/shot') {
    const name = (url.searchParams.get('name') || 'shot').replace(/[^a-zA-Z0-9_.-]/g, '_');
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const buf = Buffer.concat(chunks);
      const file = path.join(ROOT, 'shots', name.endsWith('.png') ? name : name + '.png');
      fs.writeFileSync(file, buf);
      console.log('[shot]', file, buf.length, 'bytes');
      res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
      res.end(JSON.stringify({ ok: true, file }));
    });
    return;
  }
  if (req.method === 'POST' && (url.pathname === '/log' || url.pathname === '/err')) {
    let body = '';
    req.on('data', (c) => (body += c));
    req.on('end', () => {
      const line = '[' + (url.pathname === '/err' ? 'ERROR' : 'log') + '] ' + body + '\n';
      process.stdout.write(line);
      fs.appendFileSync(path.join(ROOT, 'shots', 'console.log'), line);
      res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
      res.end('{}');
    });
    return;
  }
  let p = decodeURIComponent(url.pathname);
  if (p === '/' || p === '') p = '/index.html';
  if (p === '/console.log' || p.startsWith('/shots/')) {
    res.writeHead(403);
    res.end('no');
    return;
  }
  const file = path.normalize(path.join(ROOT, p));
  if (!file.startsWith(ROOT)) {
    res.writeHead(403);
    res.end('no');
    return;
  }
  fs.readFile(file, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end('not found: ' + p);
      return;
    }
    const ext = path.extname(file).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(data);
  });
});

server.listen(PORT, () => console.log('serving http://localhost:' + PORT));
