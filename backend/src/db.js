import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const defaultDbPath = path.resolve(__dirname, '../data/vehicle_tracker.db');

let db = null;

// Safely add a column to an existing SQLite table if missing
function ensureColumn(database, tableName, columnName, columnDef) {
  const columns = database.prepare(`PRAGMA table_info(${tableName});`).all();
  if (!columns.some((col) => col.name === columnName)) {
    database.exec(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${columnDef};`);
  }
}

// Open the backend SQLite database and create or migrate all tables
export function getBackendDb() {
  if (db) return db;

  const configuredPath = process.env.DB_PATH
    ? path.resolve(__dirname, '..', process.env.DB_PATH)
    : defaultDbPath;

  fs.mkdirSync(path.dirname(configuredPath), { recursive: true });

  db = new DatabaseSync(configuredPath);
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS vehicles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      name TEXT NOT NULL,
      make TEXT DEFAULT '',
      model TEXT DEFAULT '',
      year INTEGER,
      license_plate TEXT DEFAULT '',
      odometer INTEGER DEFAULT 0,
      fuel_type TEXT DEFAULT 'Gasoline',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      vehicle_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      amount REAL NOT NULL,
      date TEXT NOT NULL,
      odometer INTEGER,
      notes TEXT DEFAULT '',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS reminders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      vehicle_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      due_date TEXT NOT NULL,
      due_odometer INTEGER,
      repeat_interval TEXT DEFAULT 'None',
      notes TEXT DEFAULT '',
      is_completed INTEGER DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE
    );
  `);

  ensureColumn(db, 'vehicles', 'user_id', 'INTEGER');
  ensureColumn(db, 'expenses', 'user_id', 'INTEGER');
  ensureColumn(db, 'reminders', 'user_id', 'INTEGER');

  return db;
}

// Look up a user record by normalized email (includes password_hash for login check)
export function findUserByEmail(email) {
  return getBackendDb()
    .prepare('SELECT * FROM users WHERE LOWER(email) = LOWER(?);')
    .get(String(email).trim());
}

// Look up a public user profile by id
export function findUserById(id) {
  return getBackendDb()
    .prepare('SELECT id, name, email, created_at FROM users WHERE id = ?;')
    .get(Number(id));
}

// Insert a new user with a bcrypt password hash and return their public profile
export function createUser({ name, email, passwordHash }) {
  const database = getBackendDb();
  const result = database
    .prepare(
      'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?);'
    )
    .run(String(name).trim(), String(email).trim().toLowerCase(), passwordHash);
  const newUserId = Number(result.lastInsertRowid);

  // Claim any pre-auth legacy rows created before user accounts were added
  const totalUsers = database.prepare('SELECT COUNT(*) AS c FROM users;').get().c;
  if (totalUsers === 1) {
    database.prepare('UPDATE vehicles SET user_id = ? WHERE user_id IS NULL;').run(newUserId);
    database.prepare('UPDATE expenses SET user_id = ? WHERE user_id IS NULL;').run(newUserId);
    database.prepare('UPDATE reminders SET user_id = ? WHERE user_id IS NULL;').run(newUserId);
  }

  return findUserById(newUserId);
}

// Fetch all vehicles belonging to the given user
export function listVehicles(userId) {
  return getBackendDb()
    .prepare('SELECT * FROM vehicles WHERE user_id = ? ORDER BY id DESC;')
    .all(Number(userId));
}

// Create a vehicle for the given user and return the inserted row
export function createVehicle(data, userId) {
  const database = getBackendDb();
  const result = database
    .prepare(
      `INSERT INTO vehicles (user_id, name, make, model, year, license_plate, odometer, fuel_type)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?);`
    )
    .run(
      Number(userId),
      data.name,
      data.make || '',
      data.model || '',
      data.year ? Number(data.year) : null,
      data.license_plate || '',
      Number(data.odometer) || 0,
      data.fuel_type || 'Gasoline'
    );
  return database
    .prepare('SELECT * FROM vehicles WHERE id = ?;')
    .get(Number(result.lastInsertRowid));
}

// Update an existing vehicle owned by userId
export function updateVehicleById(id, data, userId) {
  const database = getBackendDb();
  const info = database
    .prepare(
      `UPDATE vehicles
       SET name = ?, make = ?, model = ?, year = ?, license_plate = ?, odometer = ?, fuel_type = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ? AND user_id = ?;`
    )
    .run(
      data.name,
      data.make || '',
      data.model || '',
      data.year ? Number(data.year) : null,
      data.license_plate || '',
      Number(data.odometer) || 0,
      data.fuel_type || 'Gasoline',
      Number(id),
      Number(userId)
    );
  if (info.changes === 0) return null;
  return database.prepare('SELECT * FROM vehicles WHERE id = ?;').get(Number(id));
}

// Delete a vehicle owned by userId
export function deleteVehicleById(id, userId) {
  const info = getBackendDb()
    .prepare('DELETE FROM vehicles WHERE id = ? AND user_id = ?;')
    .run(Number(id), Number(userId));
  return info.changes > 0;
}

// Fetch all expenses for userId (optionally filtered by vehicleId)
export function listExpenses(vehicleId = null, userId) {
  const database = getBackendDb();
  if (vehicleId) {
    return database
      .prepare(
        `SELECT e.*, v.name AS vehicle_name
         FROM expenses e
         LEFT JOIN vehicles v ON v.id = e.vehicle_id
         WHERE e.user_id = ? AND e.vehicle_id = ?
         ORDER BY e.date DESC, e.id DESC;`
      )
      .all(Number(userId), Number(vehicleId));
  }

  return database
    .prepare(
      `SELECT e.*, v.name AS vehicle_name
       FROM expenses e
       LEFT JOIN vehicles v ON v.id = e.vehicle_id
       WHERE e.user_id = ?
       ORDER BY e.date DESC, e.id DESC;`
    )
    .all(Number(userId));
}

// Create an expense record for userId and update vehicle odometer if higher
export function createExpense(data, userId) {
  const database = getBackendDb();
  const vehicleId = Number(data.vehicle_id);
  const ownedVehicle = database
    .prepare('SELECT id FROM vehicles WHERE id = ? AND user_id = ?;')
    .get(vehicleId, Number(userId));

  if (!ownedVehicle) {
    throw new Error('Vehicle not found for this user.');
  }

  const odometerValue =
    data.odometer !== undefined && data.odometer !== null && data.odometer !== ''
      ? Number(data.odometer)
      : null;

  const result = database
    .prepare(
      `INSERT INTO expenses (user_id, vehicle_id, title, category, amount, date, odometer, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?);`
    )
    .run(
      Number(userId),
      vehicleId,
      data.title,
      data.category || 'Other',
      Number(data.amount),
      data.date,
      odometerValue,
      data.notes || ''
    );

  if (odometerValue !== null && Number.isFinite(odometerValue)) {
    database
      .prepare(
        `UPDATE vehicles
         SET odometer = MAX(COALESCE(odometer, 0), ?), updated_at = CURRENT_TIMESTAMP
         WHERE id = ? AND user_id = ?;`
      )
      .run(odometerValue, vehicleId, Number(userId));
  }

  return database
    .prepare(
      `SELECT e.*, v.name AS vehicle_name
       FROM expenses e
       LEFT JOIN vehicles v ON v.id = e.vehicle_id
       WHERE e.id = ?;`
    )
    .get(Number(result.lastInsertRowid));
}

// Update an existing expense owned by userId
export function updateExpenseById(id, data, userId) {
  const database = getBackendDb();
  const odometerValue =
    data.odometer !== undefined && data.odometer !== null && data.odometer !== ''
      ? Number(data.odometer)
      : null;

  const info = database
    .prepare(
      `UPDATE expenses
       SET vehicle_id = ?, title = ?, category = ?, amount = ?, date = ?, odometer = ?, notes = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ? AND user_id = ?;`
    )
    .run(
      Number(data.vehicle_id),
      data.title,
      data.category || 'Other',
      Number(data.amount),
      data.date,
      odometerValue,
      data.notes || '',
      Number(id),
      Number(userId)
    );

  if (info.changes === 0) return null;
  return database
    .prepare(
      `SELECT e.*, v.name AS vehicle_name
       FROM expenses e
       LEFT JOIN vehicles v ON v.id = e.vehicle_id
       WHERE e.id = ?;`
    )
    .get(Number(id));
}

// Delete an expense owned by userId
export function deleteExpenseById(id, userId) {
  const info = getBackendDb()
    .prepare('DELETE FROM expenses WHERE id = ? AND user_id = ?;')
    .run(Number(id), Number(userId));
  return info.changes > 0;
}

// Fetch all reminders belonging to userId
export function listReminders(userId) {
  return getBackendDb()
    .prepare(
      `SELECT r.*, v.name AS vehicle_name
       FROM reminders r
       LEFT JOIN vehicles v ON v.id = r.vehicle_id
       WHERE r.user_id = ?
       ORDER BY r.is_completed ASC, r.due_date ASC, r.id DESC;`
    )
    .all(Number(userId));
}

// Create a reminder record for userId
export function createReminder(data, userId) {
  const database = getBackendDb();
  const vehicleId = Number(data.vehicle_id);
  const ownedVehicle = database
    .prepare('SELECT id FROM vehicles WHERE id = ? AND user_id = ?;')
    .get(vehicleId, Number(userId));

  if (!ownedVehicle) {
    throw new Error('Vehicle not found for this user.');
  }

  const dueOdometer =
    data.due_odometer !== undefined &&
    data.due_odometer !== null &&
    data.due_odometer !== ''
      ? Number(data.due_odometer)
      : null;

  const result = database
    .prepare(
      `INSERT INTO reminders (user_id, vehicle_id, title, due_date, due_odometer, repeat_interval, notes, is_completed)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?);`
    )
    .run(
      Number(userId),
      vehicleId,
      data.title,
      data.due_date,
      dueOdometer,
      data.repeat_interval || 'None',
      data.notes || '',
      data.is_completed ? 1 : 0
    );

  return database
    .prepare(
      `SELECT r.*, v.name AS vehicle_name
       FROM reminders r
       LEFT JOIN vehicles v ON v.id = r.vehicle_id
       WHERE r.id = ?;`
    )
    .get(Number(result.lastInsertRowid));
}

// Update an existing reminder owned by userId
export function updateReminderById(id, data, userId) {
  const database = getBackendDb();
  const dueOdometer =
    data.due_odometer !== undefined &&
    data.due_odometer !== null &&
    data.due_odometer !== ''
      ? Number(data.due_odometer)
      : null;

  const info = database
    .prepare(
      `UPDATE reminders
       SET vehicle_id = ?, title = ?, due_date = ?, due_odometer = ?, repeat_interval = ?, notes = ?, is_completed = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ? AND user_id = ?;`
    )
    .run(
      Number(data.vehicle_id),
      data.title,
      data.due_date,
      dueOdometer,
      data.repeat_interval || 'None',
      data.notes || '',
      data.is_completed ? 1 : 0,
      Number(id),
      Number(userId)
    );

  if (info.changes === 0) return null;
  return database
    .prepare(
      `SELECT r.*, v.name AS vehicle_name
       FROM reminders r
       LEFT JOIN vehicles v ON v.id = r.vehicle_id
       WHERE r.id = ?;`
    )
    .get(Number(id));
}

// Delete a reminder owned by userId
export function deleteReminderById(id, userId) {
  const info = getBackendDb()
    .prepare('DELETE FROM reminders WHERE id = ? AND user_id = ?;')
    .run(Number(id), Number(userId));
  return info.changes > 0;
}
