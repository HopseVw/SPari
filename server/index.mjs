import { createReadStream } from 'node:fs';
import { mkdir, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { dirname, extname, isAbsolute, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openOrders, RequestError } from './orders.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
};

export async function createOrderServer({
  file = resolve(root, '.data/orders.sqlite'),
  cookMs = 20_000,
  web = resolve(root, 'dist'),
} = {}) {
  if (!Number.isSafeInteger(cookMs) || cookMs < 1) {
    throw new Error('COOK_MS must be a positive integer');
  }
  if (file !== ':memory:') await mkdir(dirname(file), { recursive: true });

  const orders = openOrders(file, cookMs);
  orders.advance();
  const timer = setInterval(() => {
    try {
      orders.advance();
    } catch (error) {
      console.error('Ошибка обработки очереди:', error);
    }
  }, Math.min(cookMs, 250));
  timer.unref();

  const server = createServer(async (req, res) => {
    try {
      const { pathname } = new URL(req.url, 'http://localhost');
      if (!pathname.startsWith('/api/')) {
        await serveWeb(req, res, web, pathname);
        return;
      }

      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
      res.setHeader('Cache-Control', 'no-store');

      if (req.method === 'OPTIONS') {
        res.writeHead(204).end();
      } else if (req.method === 'GET' && pathname === '/api/health') {
        json(res, 200, { ok: true });
      } else if (req.method === 'POST' && pathname === '/api/session') {
        json(res, 201, { token: orders.createClient() });
      } else if (pathname === '/api/orders') {
        const token = req.headers.authorization?.match(/^Bearer ([0-9a-f-]{36})$/)?.[1];
        if (!orders.accepts(token)) throw new RequestError(401, 'Сессия истекла.');

        if (req.method === 'GET') {
          json(res, 200, orders.list(token));
        } else if (req.method === 'POST') {
          const result = orders.submit(token, await readJson(req));
          json(res, result.created ? 201 : 200, result.order);
        } else {
          res.setHeader('Allow', 'GET, POST, OPTIONS');
          throw new RequestError(405, 'Метод недоступен.');
        }
      } else {
        throw new RequestError(404, 'Страница не найдена.');
      }
    } catch (error) {
      if (res.destroyed) return;
      if (error instanceof RequestError) {
        json(res, error.status, { message: error.message });
      } else {
        console.error(error);
        json(res, 500, { message: 'Сервер временно недоступен.' });
      }
    }
  });
  server.once('close', () => {
    clearInterval(timer);
    orders.close();
  });
  return server;
}

function json(res, status, value) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(value));
}

async function readJson(req) {
  const chunks = [];
  let length = 0;
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    length += chunk.length;
    if (length > 8192) {
      req.resume();
      throw new RequestError(413, 'Слишком большой заказ.');
    }
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new RequestError(400, 'Не удалось прочитать заказ.');
  }
}

async function serveWeb(req, res, web, pathname) {
  if (req.method !== 'GET' && req.method !== 'HEAD') throw new RequestError(405, 'Метод недоступен.');
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    throw new RequestError(400, 'Некорректный адрес.');
  }
  const file = resolve(web, '.' + (decoded === '/' ? '/index.html' : decoded));
  const within = relative(web, file);
  if (within.startsWith('..') || isAbsolute(within) || decoded.includes('\\')) {
    throw new RequestError(404, 'Страница не найдена.');
  }
  const info = await stat(file).catch(() => null);
  if (!info?.isFile()) throw new RequestError(404, 'Страница не найдена.');

  res.writeHead(200, {
    'Content-Type': types[extname(file)] ?? 'application/octet-stream',
    'Content-Length': info.size,
    'X-Content-Type-Options': 'nosniff',
  });
  if (req.method === 'HEAD') res.end();
  else createReadStream(file).on('error', () => res.destroy()).pipe(res);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT ?? 8787);
  const server = await createOrderServer({
    file: process.env.ORDERS_DB,
    cookMs: Number(process.env.COOK_MS ?? 20_000),
  });
  server.listen(port, '0.0.0.0', () => console.log(`Хруст · http://localhost:${port}`));
}
