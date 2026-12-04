import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const menu = new Map(
  JSON.parse(readFileSync(new URL('../shared/menu.json', import.meta.url), 'utf8'))
    .map((item) => [item.id, item]),
);

export class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function openOrders(file, cookMs) {
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA busy_timeout = 5000;
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS clients (
      token TEXT PRIMARY KEY
    );
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY,
      token TEXT NOT NULL REFERENCES clients(token),
      request_id TEXT NOT NULL,
      items TEXT NOT NULL,
      total INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'queued' CHECK(status IN ('queued', 'cooking', 'ready')),
      created_at INTEGER NOT NULL,
      started_at INTEGER,
      ready_at INTEGER,
      UNIQUE(token, request_id)
    );
    CREATE UNIQUE INDEX IF NOT EXISTS single_cook ON orders(status) WHERE status = 'cooking';
    CREATE INDEX IF NOT EXISTS waiting_orders ON orders(id) WHERE status = 'queued';
  `);

  const createClient = db.prepare('INSERT INTO clients (token) VALUES (?)');
  const findClient = db.prepare('SELECT 1 FROM clients WHERE token = ?');
  const insert = db.prepare(`
    INSERT INTO orders (token, request_id, items, total, created_at)
    VALUES (?, ?, ?, ?, ?) ON CONFLICT(token, request_id) DO NOTHING
  `);
  const select = `
    SELECT orders.*,
      CASE WHEN status = 'queued' THEN (
        SELECT COUNT(*) FROM orders AS older WHERE older.id < orders.id AND older.status != 'ready'
      ) ELSE 0 END AS ahead
    FROM orders WHERE token = ?
  `;
  const findOrder = db.prepare(select + ' AND request_id = ?');
  const listOrders = db.prepare(select + ' ORDER BY id DESC');
  const finish = db.prepare(`
    UPDATE orders SET status = 'ready' WHERE status = 'cooking' AND ready_at <= ?
  `);
  const start = db.prepare(`
    UPDATE orders SET status = 'cooking', started_at = ?, ready_at = ?
    WHERE id = (SELECT id FROM orders WHERE status = 'queued' ORDER BY id LIMIT 1)
      AND NOT EXISTS (SELECT 1 FROM orders WHERE status = 'cooking')
  `);

  function advance() {
    db.exec('BEGIN IMMEDIATE');
    try {
      const now = Date.now();
      finish.run(now);
      start.run(now, now + cookMs);
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }

  return {
    advance,
    close: () => db.close(),
    createClient() {
      const token = randomUUID();
      createClient.run(token);
      return token;
    },
    accepts(token) {
      return Boolean(token && findClient.get(token));
    },
    list(token) {
      return listOrders.all(token).map(publicOrder);
    },
    submit(token, body) {
      const { requestId, items, total } = readOrder(body);
      const snapshot = JSON.stringify(items);
      const { changes } = insert.run(token, requestId, snapshot, total, Date.now());
      advance();
      const order = findOrder.get(token, requestId);
      const saved = JSON.parse(order.items);
      if (saved.length !== items.length || saved.some((item, index) =>
        item.id !== items[index].id || item.quantity !== items[index].quantity
      )) {
        throw new RequestError(409, 'Этот номер запроса уже использован для другой корзины.');
      }
      return { created: changes === 1, order: publicOrder(order) };
    },
  };
}

function readOrder(body) {
  if (
    typeof body?.requestId !== 'string'
    || !/^[a-zA-Z0-9-]{12,80}$/.test(body.requestId)
    || !Array.isArray(body.items)
    || body.items.length < 1
    || body.items.length > menu.size
  ) {
    throw new RequestError(400, 'Проверьте состав корзины.');
  }

  const seen = new Set();
  const items = body.items.map((entry) => {
    const item = menu.get(entry?.id);
    const quantity = entry?.quantity;
    if (!item || seen.has(item.id) || !Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
      throw new RequestError(400, 'Проверьте позиции и количество в корзине.');
    }
    seen.add(item.id);
    return { id: item.id, name: item.name, price: item.price, quantity };
  }).sort((a, b) => a.id.localeCompare(b.id));

  return {
    requestId: body.requestId,
    items,
    total: items.reduce((sum, item) => sum + item.price * item.quantity, 0),
  };
}

function publicOrder(row) {
  return {
    id: row.id,
    items: JSON.parse(row.items),
    total: row.total,
    status: row.status,
    ahead: row.ahead,
    createdAt: row.created_at,
    startedAt: row.started_at,
    readyAt: row.status === 'ready' ? row.ready_at : null,
  };
}
