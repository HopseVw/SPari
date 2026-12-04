import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, rm, rmdir } from 'node:fs/promises';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { duplexPair } from 'node:stream';
import { test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { createOrderServer } from './index.mjs';

async function open(options) {
  const server = await createOrderServer(options);
  function send(path, { method = 'GET', token, body } = {}) {
    // Let Node parse the HTTP messages over in-memory sockets.
    const [clientSocket, serverSocket] = duplexPair();
    server.emit('connection', serverSocket);
    return new Promise((resolve, reject) => {
      const req = request({
        path: '/api' + path,
        method,
        createConnection: () => clientSocket,
        headers: {
          Connection: 'close',
          'Content-Type': 'application/json',
          ...(token ? { Authorization: 'Bearer ' + token } : {}),
        },
      }, async (res) => {
        try {
          const chunks = [];
          for await (const chunk of res) chunks.push(chunk);
          resolve({ status: res.statusCode, data: JSON.parse(Buffer.concat(chunks).toString('utf8')) });
        } catch (error) {
          reject(error);
        }
      });
      req.on('error', reject);
      req.end(body && JSON.stringify(body));
    });
  }
  return {
    client: async () => (await send('/session', { method: 'POST' })).data.token,
    submit: (token, body) => send('/orders', { method: 'POST', token, body }),
    orders: (token) => send('/orders', { token }),
    async close() {
      const closed = once(server, 'close');
      server.close();
      await closed;
    },
  };
}

function basket(requestId, quantity = 1) {
  return { requestId, items: [{ id: 'burger', quantity }] };
}

test('one kitchen processes simultaneous orders from separate clients in FIFO order', async (t) => {
  const api = await open({ file: ':memory:', cookMs: 400 });
  t.after(() => api.close());
  const tokens = await Promise.all(Array.from({ length: 4 }, () => api.client()));

  const created = await Promise.all(tokens.map(async (token, n) => {
    const { status, data } = await api.submit(token, basket(`order-number-${n}`));
    assert.equal(status, 201);
    return { token, ...data };
  }));
  created.sort((a, b) => a.id - b.id);
  assert.deepEqual(created.map(({ status, ahead }) => [status, ahead]), [
    ['cooking', 0], ['queued', 1], ['queued', 2], ['queued', 3],
  ]);
  assert.equal((await api.orders()).status, 401);

  let finished;
  const deadline = Date.now() + 5000;
  do {
    finished = await Promise.all(created.map(async ({ token, id }) => {
      const { data } = await api.orders(token);
      assert.deepEqual(data.map((order) => order.id), [id]);
      return data[0];
    }));
    if (finished.every((order) => order.status === 'ready')) break;
    await delay(50);
  } while (Date.now() < deadline);
  assert.ok(finished.every((order) => order.status === 'ready'));
  finished.slice(1).forEach((current, index) => {
    assert.ok(current.startedAt >= finished[index].readyAt);
    assert.ok(current.readyAt > current.startedAt);
  });
});

test('a concurrent retry is deduplicated and the queue survives a restart', async (t) => {
  const folder = await mkdtemp(join(tmpdir(), 'hrust-'));
  const options = { file: join(folder, 'orders.sqlite'), cookMs: 300 };
  let api = await open(options);
  t.after(async () => {
    await api?.close();
    for (const suffix of ['', '-wal', '-shm']) await rm(options.file + suffix, { force: true });
    await rmdir(folder);
  });

  const token = await api.client();
  const payload = { ...basket('repeat-order-1', 2), total: 1 };
  const results = await Promise.all([api.submit(token, payload), api.submit(token, payload)]);
  assert.deepEqual(results.map(({ status }) => status).sort(), [200, 201]);
  assert.equal(results[0].data.id, results[1].data.id);
  assert.equal(results[0].data.total, 638);
  assert.equal((await api.submit(token, basket('repeat-order-1', 3))).status, 409);
  assert.equal((await api.submit(token, basket('invalid-order-1', 21))).status, 400);
  await api.submit(token, basket('next-order-1'));

  await api.close();
  api = undefined;
  api = await open(options);
  const restored = await api.orders(token);
  assert.deepEqual(restored.data.map((order) => order.id), [2, 1]);
  const deadline = Date.now() + 5000;
  let latest = restored.data;
  while (latest.some((order) => order.status !== 'ready') && Date.now() < deadline) {
    await delay(50);
    latest = (await api.orders(token)).data;
  }
  assert.deepEqual(latest.map((order) => order.status), ['ready', 'ready']);
  assert.ok(latest[0].startedAt >= latest[1].readyAt);
});
