import * as SQLite from 'expo-sqlite';

let dbInstance = null;

// Open and return a singleton SQLite database connection
export async function getDatabase() {
  if (!dbInstance) {
    dbInstance = await SQLite.openDatabaseAsync('vehicle_tracker.db');
    await dbInstance.execAsync('PRAGMA foreign_keys = ON;');
  }
  return dbInstance;
}

// Add a column safely to an existing table if it is missing
async function ensureColumn(db, tableName, columnName, columnDef) {
  const columns = await db.getAllAsync(`PRAGMA table_info(${tableName});`);
  const exists = columns.some((col) => col.name === columnName);
  if (!exists) {
    await db.execAsync(
      `ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${columnDef};`
    );
  }
}

// Create all required database tables and apply sync column migrations
export async function initDatabase() {
  const db = await getDatabase();

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS vehicles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      make TEXT DEFAULT '',
      model TEXT DEFAULT '',
      year INTEGER,
      license_plate TEXT DEFAULT '',
      odometer INTEGER DEFAULT 0,
      fuel_type TEXT DEFAULT 'Gasoline',
      backend_id INTEGER,
      synced INTEGER DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      vehicle_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      amount REAL NOT NULL,
      date TEXT NOT NULL,
      odometer INTEGER,
      notes TEXT DEFAULT '',
      backend_id INTEGER,
      synced INTEGER DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS reminders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      vehicle_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      due_date TEXT NOT NULL,
      due_odometer INTEGER,
      repeat_interval TEXT DEFAULT 'None',
      notes TEXT DEFAULT '',
      is_completed INTEGER DEFAULT 0,
      notification_id TEXT,
      backend_id INTEGER,
      synced INTEGER DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE
    );
  `);

  // Upgrade tables created before backend sync columns were introduced
  await ensureColumn(db, 'vehicles', 'backend_id', 'INTEGER');
  await ensureColumn(db, 'vehicles', 'synced', 'INTEGER DEFAULT 0');
  await ensureColumn(db, 'expenses', 'backend_id', 'INTEGER');
  await ensureColumn(db, 'expenses', 'synced', 'INTEGER DEFAULT 0');
  await ensureColumn(db, 'reminders', 'backend_id', 'INTEGER');
  await ensureColumn(db, 'reminders', 'synced', 'INTEGER DEFAULT 0');

  return db;
}

// Mark a local record as synced with its corresponding backend id
export async function markRecordSynced(tableName, localId, backendId) {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE ${tableName} SET backend_id = ?, synced = 1 WHERE id = ?;`,
    [backendId, localId]
  );
}

// Fetch all vehicles ordered from newest to oldest
export async function getVehicles() {
  const db = await getDatabase();
  return db.getAllAsync('SELECT * FROM vehicles ORDER BY id DESC;');
}

// Insert a new vehicle record and return its newly created row
export async function insertVehicle(vehicle) {
  const db = await getDatabase();
  const result = await db.runAsync(
    `INSERT INTO vehicles (name, make, model, year, license_plate, odometer, fuel_type, synced)
     VALUES (?, ?, ?, ?, ?, ?, ?, 0);`,
    [
      vehicle.name,
      vehicle.make || '',
      vehicle.model || '',
      vehicle.year ? Number(vehicle.year) : null,
      vehicle.license_plate || '',
      Number(vehicle.odometer) || 0,
      vehicle.fuel_type || 'Gasoline',
    ]
  );
  return db.getFirstAsync('SELECT * FROM vehicles WHERE id = ?;', [result.lastInsertRowId]);
}

// Update an existing vehicle record by id and return the updated row
export async function updateVehicle(id, vehicle) {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE vehicles
     SET name = ?, make = ?, model = ?, year = ?, license_plate = ?, odometer = ?, fuel_type = ?, synced = 0
     WHERE id = ?;`,
    [
      vehicle.name,
      vehicle.make || '',
      vehicle.model || '',
      vehicle.year ? Number(vehicle.year) : null,
      vehicle.license_plate || '',
      Number(vehicle.odometer) || 0,
      vehicle.fuel_type || 'Gasoline',
      id,
    ]
  );
  return db.getFirstAsync('SELECT * FROM vehicles WHERE id = ?;', [id]);
}

// Delete a vehicle and its cascaded expenses and reminders
export async function deleteVehicle(id) {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM vehicles WHERE id = ?;', [id]);
}

// Fetch all expenses joined with their vehicle name, newest date first
export async function getExpenses() {
  const db = await getDatabase();
  return db.getAllAsync(`
    SELECT e.*, v.name AS vehicle_name
    FROM expenses e
    LEFT JOIN vehicles v ON v.id = e.vehicle_id
    ORDER BY e.date DESC, e.id DESC;
  `);
}

// Insert a new expense record and return the stored row with vehicle name
export async function insertExpense(expense) {
  const db = await getDatabase();
  const result = await db.runAsync(
    `INSERT INTO expenses (vehicle_id, title, category, amount, date, odometer, notes, synced)
     VALUES (?, ?, ?, ?, ?, ?, ?, 0);`,
    [
      Number(expense.vehicle_id),
      expense.title,
      expense.category,
      Number(expense.amount),
      expense.date,
      expense.odometer !== undefined && expense.odometer !== '' && expense.odometer !== null
        ? Number(expense.odometer)
        : null,
      expense.notes || '',
    ]
  );
  return db.getFirstAsync(
    `SELECT e.*, v.name AS vehicle_name
     FROM expenses e
     LEFT JOIN vehicles v ON v.id = e.vehicle_id
     WHERE e.id = ?;`,
    [result.lastInsertRowId]
  );
}

// Update an existing expense record by id and return the updated row
export async function updateExpense(id, expense) {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE expenses
     SET vehicle_id = ?, title = ?, category = ?, amount = ?, date = ?, odometer = ?, notes = ?, synced = 0
     WHERE id = ?;`,
    [
      Number(expense.vehicle_id),
      expense.title,
      expense.category,
      Number(expense.amount),
      expense.date,
      expense.odometer !== undefined && expense.odometer !== '' && expense.odometer !== null
        ? Number(expense.odometer)
        : null,
      expense.notes || '',
      id,
    ]
  );
  return db.getFirstAsync(
    `SELECT e.*, v.name AS vehicle_name
     FROM expenses e
     LEFT JOIN vehicles v ON v.id = e.vehicle_id
     WHERE e.id = ?;`,
    [id]
  );
}

// Delete an expense record by id
export async function deleteExpense(id) {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM expenses WHERE id = ?;', [id]);
}

// Fetch all reminders joined with their vehicle name, incomplete and soonest first
export async function getReminders() {
  const db = await getDatabase();
  return db.getAllAsync(`
    SELECT r.*, v.name AS vehicle_name
    FROM reminders r
    LEFT JOIN vehicles v ON v.id = r.vehicle_id
    ORDER BY r.is_completed ASC, r.due_date ASC, r.id DESC;
  `);
}

// Insert a new reminder record and return the stored row with vehicle name
export async function insertReminder(reminder) {
  const db = await getDatabase();
  const result = await db.runAsync(
    `INSERT INTO reminders (vehicle_id, title, due_date, due_odometer, repeat_interval, notes, is_completed, notification_id, synced)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0);`,
    [
      Number(reminder.vehicle_id),
      reminder.title,
      reminder.due_date,
      reminder.due_odometer !== undefined &&
      reminder.due_odometer !== '' &&
      reminder.due_odometer !== null
        ? Number(reminder.due_odometer)
        : null,
      reminder.repeat_interval || 'None',
      reminder.notes || '',
      reminder.is_completed ? 1 : 0,
      reminder.notification_id || null,
    ]
  );
  return db.getFirstAsync(
    `SELECT r.*, v.name AS vehicle_name
     FROM reminders r
     LEFT JOIN vehicles v ON v.id = r.vehicle_id
     WHERE r.id = ?;`,
    [result.lastInsertRowId]
  );
}

// Update an existing reminder record by id and return the updated row
export async function updateReminder(id, reminder) {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE reminders
     SET vehicle_id = ?, title = ?, due_date = ?, due_odometer = ?, repeat_interval = ?, notes = ?, is_completed = ?, notification_id = ?, synced = 0
     WHERE id = ?;`,
    [
      Number(reminder.vehicle_id),
      reminder.title,
      reminder.due_date,
      reminder.due_odometer !== undefined &&
      reminder.due_odometer !== '' &&
      reminder.due_odometer !== null
        ? Number(reminder.due_odometer)
        : null,
      reminder.repeat_interval || 'None',
      reminder.notes || '',
      reminder.is_completed ? 1 : 0,
      reminder.notification_id || null,
      id,
    ]
  );
  return db.getFirstAsync(
    `SELECT r.*, v.name AS vehicle_name
     FROM reminders r
     LEFT JOIN vehicles v ON v.id = r.vehicle_id
     WHERE r.id = ?;`,
    [id]
  );
}

// Toggle completion state and update notification id on a reminder
export async function setReminderCompleted(id, isCompleted, notificationId = null) {
  const db = await getDatabase();
  await db.runAsync(
    'UPDATE reminders SET is_completed = ?, notification_id = ?, synced = 0 WHERE id = ?;',
    [isCompleted ? 1 : 0, notificationId, id]
  );
  return db.getFirstAsync(
    `SELECT r.*, v.name AS vehicle_name
     FROM reminders r
     LEFT JOIN vehicles v ON v.id = r.vehicle_id
     WHERE r.id = ?;`,
    [id]
  );
}

// Delete a reminder record by id
export async function deleteReminder(id) {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM reminders WHERE id = ?;', [id]);
}
