import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';

const root = resolve('dist');
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json', '.xml': 'application/xml', '.txt': 'text/plain' };
const config = JSON.parse(await readFile('vercel.json', 'utf8'));
const port = Number(process.env.PORT ?? 4310);
createServer(async (request, response) => {
  const url = new URL(request.url, 'http://127.0.0.1');
  const rawPath = url.pathname;
  async function staticFile(path) {
    const file = resolve(root, `.${path === '/' ? '/index.html' : decodeURIComponent(path)}`);
    const type = types[extname(file)];
    if (!file.startsWith(root + sep) || !type) return false;
    const content = await readFile(file).catch(error => {
      if (error.code !== 'ENOENT') throw error;
      return null;
    });
    if (!content) return false;
    response.writeHead(200, { 'Content-Type': type });
    response.end(request.method === 'HEAD' ? undefined : content);
    return true;
  }
  try {
    if (!['GET', 'HEAD'].includes(request.method)) {
      response.writeHead(405).end();
      return;
    }
    for (const route of config.routes) {
      if (route.handle === 'filesystem') {
        if (await staticFile(rawPath)) return;
        continue;
      }
      if (!route.methods.includes(request.method)) continue;
      const match = new RegExp(route.src, route.caseSensitive ? '' : 'i').exec(rawPath);
      if (!match) continue;
      const replace = template => template.replace(/\$(\d+)/g, (_, n) => match[n] ?? '');
      if (route.dest && await staticFile(replace(route.dest))) return;
      if (route.headers?.Location) {
        response.writeHead(route.status, { ...route.headers, Location: replace(route.headers.Location) + url.search });
        response.end();
        return;
      }
    }
    response.writeHead(404).end();
  } catch {
    response.writeHead(404).end();
  }
}).listen(port, '127.0.0.1');
