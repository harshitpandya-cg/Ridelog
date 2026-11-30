import 'dotenv/config';
import { getBackendDb } from '../src/db.js';

// Initialize backend SQLite database tables and print current row counts
const db = getBackendDb();

const counts = {
  users: db.prepare('SELECT COUNT(*) AS c FROM users;').get().c,
  vehicles: db.prepare('SELECT COUNT(*) AS c FROM vehicles;').get().c,
  expenses: db.prepare('SELECT COUNT(*) AS c FROM expenses;').get().c,
  reminders: db.prepare('SELECT COUNT(*) AS c FROM reminders;').get().c,
};

console.log('Backend database initialized.');
console.log(counts);
