import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const files = new Map([
  ['/', ['prototype/index.html', 'text/html; charset=utf-8']],
  ['/prototype/styles.css', ['prototype/styles.css', 'text/css; charset=utf-8']],
  ['/prototype/app.js', ['prototype/app.js', 'text/javascript; charset=utf-8']],
  ['/data/model-catalog.json', ['data/model-catalog.json', 'application/json; charset=utf-8']],
]);
const port = Number(process.env.PORT || 4173);

createServer(async (request, response) => {
  const path = new URL(request.url, 'http://localhost').pathname;
  const entry = files.get(path);
  if (request.method !== 'GET' || !entry) {
    response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    response.end('Not found');
    return;
  }
  try {
    const content = await readFile(join(projectRoot, entry[0]));
    response.writeHead(200, { 'content-type': entry[1], 'cache-control': 'no-store' });
    response.end(content);
  } catch {
    response.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' });
    response.end('Could not read prototype file');
  }
}).listen(port, '127.0.0.1', () => {
  console.log(`Prototype ready at http://127.0.0.1:${port}/`);
});
