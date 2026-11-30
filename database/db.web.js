// Web storage implementation mirroring database/db.js without requiring SQLite WASM

const STORAGE_KEY = 'rydex_web_db_v1';

let memoryFallback = null;

// Read the persisted web database snapshot from localStorage or memory fallback
function readStore() {
  const empty = {
    counters: { vehicles: 0, expenses: 0, reminders: 0 },
    vehicles: [],
    expenses: [],
    reminders: [],
  };

  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        return { ...empty, ...JSON.parse(raw) };
      }
    }
  } catch {
    // Fall back to in-memory storage when localStorage is unavailable
  }

  return memoryFallback || empty;
}

// Persist the web database snapshot back to localStorage and memory fallback
function writeStore(data) {
  memoryFallback = data;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    }
  } catch {
    // Ignore storage quota errors in restricted browser modes
  }
}

// Initialize the web storage snapshot if not present
export async function initDatabase() {
  const current = readStore();
  writeStore(current);
  return current;
}

// Mark a local record as synced with its corresponding backend id
export async function markRecordSynced(tableName, localId, backendId) {
  const store = readStore();
  if (!Array.isArray(store[tableName])) return;

  store[tableName] = store[tableName].map((row) =>
    row.id === localId ? { ...row, backend_id: backendId, synced: 1 } : row
  );
  writeStore(store);
}

// Fetch all vehicles ordered from newest to oldest
export async function getVehicles() {
  const store = readStore();
  return [...store.vehicles].sort((a, b) => b.id - a.id);
}

// Insert a new vehicle record and return its newly created row
export async function insertVehicle(vehicle) {
  const store = readStore();
  const id = (store.counters.vehicles || 0) + 1;
  store.counters.vehicles = id;

  const created = {
    id,
    name: vehicle.name,
    make: vehicle.make || '',
    model: vehicle.model || '',
    year: vehicle.year ? Number(vehicle.year) : null,
    license_plate: vehicle.license_plate || '',
    odometer: Number(vehicle.odometer) || 0,
    fuel_type: vehicle.fuel_type || 'Gasoline',
    backend_id: null,
    synced: 0,
    created_at: new Date().toISOString(),
  };

  store.vehicles.push(created);
  writeStore(store);
  return created;
}

// Update an existing vehicle record by id and return the updated row
export async function updateVehicle(id, vehicle) {
  const store = readStore();
  let updated = null;

  store.vehicles = store.vehicles.map((row) => {
    if (row.id !== Number(id)) return row;
    updated = {
      ...row,
      name: vehicle.name,
      make: vehicle.make || '',
      model: vehicle.model || '',
      year: vehicle.year ? Number(vehicle.year) : null,
      license_plate: vehicle.license_plate || '',
      odometer: Number(vehicle.odometer) || 0,
      fuel_type: vehicle.fuel_type || 'Gasoline',
      synced: 0,
    };
    return updated;
  });

  writeStore(store);
  return updated;
}

// Delete a vehicle and its cascaded expenses and reminders
export async function deleteVehicle(id) {
  const store = readStore();
  const targetId = Number(id);
  store.vehicles = store.vehicles.filter((v) => v.id !== targetId);
  store.expenses = store.expenses.filter((e) => e.vehicle_id !== targetId);
  store.reminders = store.reminders.filter((r) => r.vehicle_id !== targetId);
  writeStore(store);
}

// Attach vehicle_name from the vehicles list to an expense or reminder row
function attachVehicleName(row, vehicles) {
  const vehicle = vehicles.find((v) => v.id === row.vehicle_id);
  return { ...row, vehicle_name: vehicle ? vehicle.name : null };
}

// Fetch all expenses joined with their vehicle name, newest date first
export async function getExpenses() {
  const store = readStore();
  return [...store.expenses]
    .sort((a, b) => {
      const dateCmp = String(b.date).localeCompare(String(a.date));
      return dateCmp !== 0 ? dateCmp : b.id - a.id;
    })
    .map((e) => attachVehicleName(e, store.vehicles));
}

// Insert a new expense record and return the stored row with vehicle name
export async function insertExpense(expense) {
  const store = readStore();
  const id = (store.counters.expenses || 0) + 1;
  store.counters.expenses = id;

  const created = {
    id,
    vehicle_id: Number(expense.vehicle_id),
    title: expense.title,
    category: expense.category,
    amount: Number(expense.amount),
    date: expense.date,
    odometer:
      expense.odometer !== undefined && expense.odometer !== '' && expense.odometer !== null
        ? Number(expense.odometer)
        : null,
    notes: expense.notes || '',
    backend_id: null,
    synced: 0,
    created_at: new Date().toISOString(),
  };

  store.expenses.push(created);
  writeStore(store);
  return attachVehicleName(created, store.vehicles);
}

// Update an existing expense record by id and return the updated row
export async function updateExpense(id, expense) {
  const store = readStore();
  let updated = null;

  store.expenses = store.expenses.map((row) => {
    if (row.id !== Number(id)) return row;
    updated = {
      ...row,
      vehicle_id: Number(expense.vehicle_id),
      title: expense.title,
      category: expense.category,
      amount: Number(expense.amount),
      date: expense.date,
      odometer:
        expense.odometer !== undefined && expense.odometer !== '' && expense.odometer !== null
          ? Number(expense.odometer)
          : null,
      notes: expense.notes || '',
      synced: 0,
    };
    return updated;
  });

  writeStore(store);
  return updated ? attachVehicleName(updated, store.vehicles) : null;
}

// Delete an expense record by id
export async function deleteExpense(id) {
  const store = readStore();
  store.expenses = store.expenses.filter((e) => e.id !== Number(id));
  writeStore(store);
}

// Fetch all reminders joined with their vehicle name, incomplete and soonest first
export async function getReminders() {
  const store = readStore();
  return [...store.reminders]
    .sort((a, b) => {
      const doneCmp = (a.is_completed ? 1 : 0) - (b.is_completed ? 1 : 0);
      if (doneCmp !== 0) return doneCmp;
      const dateCmp = String(a.due_date).localeCompare(String(b.due_date));
      return dateCmp !== 0 ? dateCmp : b.id - a.id;
    })
    .map((r) => attachVehicleName(r, store.vehicles));
}

// Insert a new reminder record and return the stored row with vehicle name
export async function insertReminder(reminder) {
  const store = readStore();
  const id = (store.counters.reminders || 0) + 1;
  store.counters.reminders = id;

  const created = {
    id,
    vehicle_id: Number(reminder.vehicle_id),
    title: reminder.title,
    due_date: reminder.due_date,
    due_odometer:
      reminder.due_odometer !== undefined &&
      reminder.due_odometer !== '' &&
      reminder.due_odometer !== null
        ? Number(reminder.due_odometer)
        : null,
    repeat_interval: reminder.repeat_interval || 'None',
    notes: reminder.notes || '',
    is_completed: reminder.is_completed ? 1 : 0,
    notification_id: reminder.notification_id || null,
    backend_id: null,
    synced: 0,
    created_at: new Date().toISOString(),
  };

  store.reminders.push(created);
  writeStore(store);
  return attachVehicleName(created, store.vehicles);
}

// Update an existing reminder record by id and return the updated row
export async function updateReminder(id, reminder) {
  const store = readStore();
  let updated = null;

  store.reminders = store.reminders.map((row) => {
    if (row.id !== Number(id)) return row;
    updated = {
      ...row,
      vehicle_id: Number(reminder.vehicle_id),
      title: reminder.title,
      due_date: reminder.due_date,
      due_odometer:
        reminder.due_odometer !== undefined &&
        reminder.due_odometer !== '' &&
        reminder.due_odometer !== null
          ? Number(reminder.due_odometer)
          : null,
      repeat_interval: reminder.repeat_interval || 'None',
      notes: reminder.notes || '',
      is_completed: reminder.is_completed ? 1 : 0,
      notification_id: reminder.notification_id || null,
      synced: 0,
    };
    return updated;
  });

  writeStore(store);
  return updated ? attachVehicleName(updated, store.vehicles) : null;
}

// Toggle completion state and update notification id on a reminder
export async function setReminderCompleted(id, isCompleted, notificationId = null) {
  const store = readStore();
  let updated = null;

  store.reminders = store.reminders.map((row) => {
    if (row.id !== Number(id)) return row;
    updated = {
      ...row,
      is_completed: isCompleted ? 1 : 0,
      notification_id: notificationId,
      synced: 0,
    };
    return updated;
  });

  writeStore(store);
  return updated ? attachVehicleName(updated, store.vehicles) : null;
}

// Delete a reminder record by id
export async function deleteReminder(id) {
  const store = readStore();
  store.reminders = store.reminders.filter((r) => r.id !== Number(id));
  writeStore(store);
}
