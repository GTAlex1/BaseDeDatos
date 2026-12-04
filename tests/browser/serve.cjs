// Sirve una copia local para probar el editor real sin credenciales ni datos de usuarios.
const http = require('node:http');
const {readFile} = require('node:fs/promises');
const {resolve, sep, extname} = require('node:path');
const root = resolve(__dirname, '../..');
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
};

http.createServer(async (req, res) => {
  try {
    const {pathname} = new URL(req.url, 'http://127.0.0.1');
    const file = resolve(root, '.' + decodeURIComponent(pathname));
    const type = types[extname(file)];
    if (!file.startsWith(root + sep) || !type) {
      res.writeHead(404).end();
      return;
    }
    const content = await readFile(file);
    res.writeHead(200, {'Content-Type': type}).end(content);
  } catch {
    res.writeHead(404).end();
  }
}).listen(4173, '127.0.0.1');
