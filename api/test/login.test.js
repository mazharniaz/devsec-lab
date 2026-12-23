import test from 'node:test';
import assert from 'node:assert/strict';
import { app } from '../src/server.js';

const post = async (port, body) =>
  fetch(`http://127.0.0.1:${port}/api/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

test('valid login still returns 200', async () => {
  const email = process.env.SEED_ADMIN_EMAIL;
  const password = process.env.SEED_ADMIN_PASSWORD;
  const server = app.listen(0);
  const { port } = server.address();
  const res = await post(port, { email, password });
  server.close();
  assert.equal(res.status, 200);
});

test('login is rate limited after too many failed attempts', async () => {
  const email = process.env.SEED_ADMIN_EMAIL;
  const server = app.listen(0);
  const { port } = server.address();

  let blocked = false;
  for (let i = 0; i < 25; i++) {
    const res = await post(port, { email, password: 'definitely-wrong' });
    if (res.status === 429) {
      blocked = true;
      break;
    }
  }
  server.close();
  assert.ok(blocked, 'expected a 429 after exceeding the limit');
});