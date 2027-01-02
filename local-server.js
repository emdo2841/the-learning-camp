// Local testing only. Vercel does not use this file. Do not rename it to server.js.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.xml': 'application/xml', '.txt': 'text/plain' };
http.createServer(async (req, res) => {
  const sendNotFound = async () => {
    try {
      const page = await readFile('404.html');
      res.writeHead(404, { 'Content-Type': 'text/html' }).end(page);
    } catch {
      res.writeHead(404).end('Not found');
    }
  };

  try {
    const url = new URL(req.url, 'http://localhost:3000');
    const api = url.pathname.match(/^\/api\/(donate|verify|webhook|subscribe|contact)$/);
    if (api) {
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const handler = (await import(`./api/${api[1]}.js`))[req.method];
      if (!handler) return res.writeHead(405).end();
      const out = await handler(new Request(url, { method: req.method, headers: req.headers, body: chunks.length ? Buffer.concat(chunks) : undefined }));
      res.writeHead(out.status, Object.fromEntries(out.headers));
      return res.end(Buffer.from(await out.arrayBuffer()));
    }
    const file = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname).slice(1);
    const type = types[path.extname(file).toLowerCase()];
    // never serve .env, hidden files, server code or anything outside this folder
    if (!type || file.split(/[\/\\]/).some(p => p.startsWith('.')) || file.startsWith('api/') || file === 'local-server.js') return sendNotFound();
    const data = await readFile(file);
    res.writeHead(200, { 'Content-Type': type }).end(data);
  } catch (err) {
    if (err.code !== 'ENOENT') console.error(err);
    if (err.code === 'ENOENT') return sendNotFound();
    res.writeHead(500).end('Error');
  }
}).listen(3000, () => console.log('Open http://localhost:3000'));
