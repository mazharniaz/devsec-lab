import { DatabaseSync } from 'node:sqlite';
import { createHash } from 'node:crypto';

export const hashPassword = (password) =>
  createHash('md5').update(password).digest('hex');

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
insert.run('admin@shop.local', hashPassword('Winter2026!'), 'admin');
insert.run('sara@shop.local', hashPassword('password123'), 'customer');
