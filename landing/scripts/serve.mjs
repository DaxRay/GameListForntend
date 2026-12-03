import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('..', import.meta.url));
const port = Number(process.env.PORT ?? 8767);
const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml' };
const allowedFiles = new Set(['index.html', 'styles.css', 'app.js']);

const server = http.createServer(async (request, response) => {
  if (!['GET', 'HEAD'].includes(request.method)) {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }
  try {
    const url = new URL(request.url, 'http://localhost');
    const relative = decodeURIComponent(url.pathname).replace(/^\/+/, '') || 'index.html';
    // Сервер раздаёт только страницу и её ресурсы, без .git и документов проекта.
    const isAsset = /^assets\/[a-z0-9-]+\.svg$/.test(relative);
    if (!allowedFiles.has(relative) && !isAsset) {
      response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Страница не найдена');
      return;
    }
    const target = path.join(root, relative);
    const info = await stat(target);
    if (!info.isFile()) throw new Error('Not a file');
    const content = await readFile(target);
    response.writeHead(200, { 'Content-Type': mime[path.extname(target)], 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    response.end(request.method === 'HEAD' ? undefined : content);
  } catch (error) {
    const status = error instanceof URIError ? 400 : 404;
    response.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' }).end(status === 400 ? 'Некорректный адрес' : 'Файл не найден');
  }
});
server.on('error', (error) => { console.error(`Не удалось запустить предпросмотр: ${error.message}`); process.exitCode = 1; });
server.listen(port, '127.0.0.1', () => console.log(`PlayShelf: http://127.0.0.1:${port}/`));
