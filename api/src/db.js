import { DatabaseSync } from 'node:sqlite';
import bcrypt from 'bcrypt';

const saltRounds = 10;

export const hashPassword = (password) => bcrypt.hashSync(password, saltRounds);

export const db = new DatabaseSync(':memory:');

db.exec(`
  CREATE TABLE users (
    id INTEGER PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT NOT NULL
  )
`);

const insert = db.prepare(
  'INSERT INTO users (email, password, role) VALUES (?, ?, ?)'
);

// Seed an admin ONLY from configuration. No credentials live in source.
const adminEmail = process.env.SEED_ADMIN_EMAIL;
const adminPassword = process.env.SEED_ADMIN_PASSWORD;
if (adminEmail && adminPassword) {
  insert.run(adminEmail, hashPassword(adminPassword), 'admin');
} else {
  console.warn('No SEED_ADMIN_* provided — starting with an empty user table.');
}
