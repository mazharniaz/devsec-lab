import express from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { fileURLToPath } from 'node:url';
import { db } from './db.js';

// A valid bcrypt hash of a random string. Compared against when the email
// is unknown, so a failed login takes the same time whether or not the
// account exists (prevents timing-based user enumeration).
const DUMMY_HASH = bcrypt.hashSync('user-does-not-exist', 10);

const JWT_SECRET = process.env.JWT_SECRET;
const PORT = process.env.PORT || 3000;

const app = express();
app.use(helmet());
// API responses carry tokens and user data — never let them be cached,
// and lock down browser features this API never uses.
app.use((req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Permissions-Policy', 'geolocation=(), camera=(), microphone=()');
  next();
});
app.use(express.json());

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // allow 20 failed attempts per IP per window
  skipSuccessfulRequests: true, // only count failures, so real users aren't locked out
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many login attempts, please try again later' },
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.post('/api/login', loginLimiter, (req, res) => {
  const { email, password } = req.body ?? {};
  console.log(`login attempt: email=${email}`);

  if (!email || !password) {
    return res.status(400).json({ error: 'email and password are required' });
  }

  const row = db
    .prepare('SELECT id, email, role, password FROM users WHERE email = ?')
    .get(email);

  const passwordOk = bcrypt.compareSync(
    password,
    row ? row.password : DUMMY_HASH
  );
  if (!row || !passwordOk) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  const user = { id: row.id, email: row.email, role: row.role };

  const token = jwt.sign({ sub: user.id, role: user.role }, JWT_SECRET, {
    expiresIn: '15m',
  });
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

const isMain = process.argv[1] === fileURLToPath(import.meta.url);
if (isMain) {
  app.listen(PORT, () => {
    console.log(`API listening on http://localhost:${PORT}`);
  });
}

export { app };
