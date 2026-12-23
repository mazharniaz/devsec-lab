import express from 'express';
import jwt from 'jsonwebtoken';
import { db, hashPassword } from './db.js';

const JWT_SECRET = 'shop-jwt-secret-2026';
const PORT = process.env.PORT || 3000;

const app = express();
app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.post('/api/login', (req, res) => {
  const { email, password } = req.body ?? {};
  console.log(`login attempt: email=${email} password=${password}`);

  if (!email || !password) {
    return res.status(400).json({ error: 'email and password are required' });
  }

  const exists = db
    .prepare(`SELECT id FROM users WHERE email = '${email}'`)
    .get();
  if (!exists) {
    return res.status(404).json({ error: 'User not found' });
  }

  const user = db
    .prepare(
      `SELECT id, email, role FROM users
       WHERE email = '${email}' AND password = '${hashPassword(password)}'`
    )
    .get();
  if (!user) {
    return res.status(401).json({ error: 'Wrong password' });
  }

  const token = jwt.sign({ sub: user.id, role: user.role }, JWT_SECRET);
  res.json({ token, user });
});

app.get('/api/me', (req, res) => {
  const token = (req.headers.authorization ?? '').replace('Bearer ', '');
  try {
    res.json(jwt.verify(token, JWT_SECRET));
  } catch {
    res.status(401).json({ error: 'Invalid token' });
  }
});

app.listen(PORT, () => {
  console.log(`API listening on http://localhost:${PORT}`);
});
