import { create } from 'zustand';
import {
  deleteExpense as dbDeleteExpense,
  deleteReminder as dbDeleteReminder,
  deleteVehicle as dbDeleteVehicle,
  getExpenses,
  getReminders,
  getVehicles,
  insertExpense,
  insertReminder,
  insertVehicle,
  markRecordSynced,
  setReminderCompleted,
  updateExpense as dbUpdateExpense,
  updateReminder as dbUpdateReminder,
  updateVehicle as dbUpdateVehicle,
} from '../database/db';
import {
  apiCreateExpense,
  apiCreateReminder,
  apiCreateVehicle,
  apiDeleteExpense,
  apiDeleteReminder,
  apiDeleteVehicle,
  apiFetchMe,
  apiLogin,
  apiRegister,
  apiUpdateExpense,
  apiUpdateReminder,
  apiUpdateVehicle,
  setApiAuthToken,
} from '../utils/api';
import {
  clearAuthSession,
  loadAuthSession,
  loadBiometricEnabled,
  saveAuthSession,
  saveBiometricEnabled,
} from '../utils/authStorage';
import {
  isBiometricAvailable,
  promptBiometricUnlock,
} from '../utils/biometrics';
import { parseISODate } from '../utils/helpers';
import {
  cancelReminderNotification,
  scheduleReminderNotification,
} from '../utils/notifications';

// Push a single local vehicle to the backend and return its backend id
async function syncVehicleToBackend(vehicle) {
  if (!vehicle) return null;
  if (vehicle.backend_id && vehicle.synced) return vehicle.backend_id;

  const payload = {
    name: vehicle.name,
    make: vehicle.make,
    model: vehicle.model,
    year: vehicle.year,
    license_plate: vehicle.license_plate,
    odometer: vehicle.odometer,
    fuel_type: vehicle.fuel_type,
  };

  const remote = vehicle.backend_id
    ? await apiUpdateVehicle(vehicle.backend_id, payload)
    : await apiCreateVehicle(payload);

  if (remote?.id) {
    await markRecordSynced('vehicles', vehicle.id, remote.id);
    return remote.id;
  }
  return null;
}

const useStore = create((set, get) => ({
  user: null,
  token: null,
  isAuthenticated: false,
  biometricEnabled: false,
  isBiometricLocked: false,
  vehicles: [],
  expenses: [],
  reminders: [],
  selectedVehicleId: null,
  selectedCategory: 'All',
  isLoading: false,
  syncStatus: 'idle',

  // Restore saved JWT session and biometric lock state on startup
  restoreSession: async () => {
    const [saved, bioPref, bioAvailable] = await Promise.all([
      loadAuthSession(),
      loadBiometricEnabled(),
      isBiometricAvailable(),
    ]);
    const biometricActive = Boolean(bioPref && bioAvailable);

    if (!saved?.token || !saved?.user) {
      setApiAuthToken(null);
      set({
        user: null,
        token: null,
        isAuthenticated: false,
        biometricEnabled: biometricActive,
        isBiometricLocked: false,
      });
      return false;
    }

    setApiAuthToken(saved.token);
    set({
      user: saved.user,
      token: saved.token,
      isAuthenticated: true,
      biometricEnabled: biometricActive,
      isBiometricLocked: biometricActive,
    });

    // Silently validate JWT with backend when reachable; keep offline access if server is down
    apiFetchMe()
      .then(async (freshUser) => {
        if (freshUser) {
          await saveAuthSession({ token: saved.token, user: freshUser });
          set({ user: freshUser });
        }
      })
      .catch(async (err) => {
        if (err?.status === 401) {
          await clearAuthSession();
          setApiAuthToken(null);
          set({
            user: null,
            token: null,
            isAuthenticated: false,
            isBiometricLocked: false,
          });
        }
      });

    return true;
  },

  // Enable or disable biometric app lock, optionally confirming with a biometric prompt
  setBiometricLock: async (enabled, requirePrompt = true) => {
    if (enabled && requirePrompt) {
      const result = await promptBiometricUnlock('Enable Biometric Lock for Rydex');
      if (!result?.success) {
        return false;
      }
    }
    await saveBiometricEnabled(Boolean(enabled));
    set({ biometricEnabled: Boolean(enabled), isBiometricLocked: false });
    return true;
  },

  // Unlock the app after passing the native biometric check
  unlockWithBiometrics: async () => {
    const result = await promptBiometricUnlock('Unlock Rydex Garage');
    if (result?.success) {
      set({ isBiometricLocked: false });
      return true;
    }
    return false;
  },

  // Sign in with email and password, persist JWT, and trigger background sync
  login: async (email, password) => {
    const { token, user } = await apiLogin({ email, password });
    setApiAuthToken(token);
    await saveAuthSession({ token, user });
    set({ user, token, isAuthenticated: true, isBiometricLocked: false });
    get().syncPending().catch(() => {});
    return user;
  },

  // Register a new user, persist JWT, and trigger background sync
  register: async (name, email, password) => {
    const { token, user } = await apiRegister({ name, email, password });
    setApiAuthToken(token);
    await saveAuthSession({ token, user });
    set({ user, token, isAuthenticated: true, isBiometricLocked: false });
    get().syncPending().catch(() => {});
    return user;
  },

  // Sign out and clear the persisted JWT session
  logout: async () => {
    await clearAuthSession();
    setApiAuthToken(null);
    set({
      user: null,
      token: null,
      isAuthenticated: false,
      isBiometricLocked: false,
    });
  },

  // Load all vehicles, expenses, and reminders from local SQLite and trigger background backend sync
  loadAll: async () => {
    set({ isLoading: true });
    try {
      const [vehicles, expenses, reminders] = await Promise.all([
        getVehicles(),
        getExpenses(),
        getReminders(),
      ]);
      set({ vehicles, expenses, reminders, isLoading: false });

      // Sync any unsynced offline records to the backend when signed in
      if (get().token) {
        get().syncPending().catch(() => {});
      }
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  // Push any locally unsynced vehicles, expenses, and reminders to the backend server
  syncPending: async () => {
    if (!get().token) {
      set({ syncStatus: 'idle' });
      return;
    }
    set({ syncStatus: 'syncing' });
    try {
      const currentVehicles = await getVehicles();
      const vehicleBackendMap = new Map();

      for (const vehicle of currentVehicles) {
        if (vehicle.backend_id && vehicle.synced) {
          vehicleBackendMap.set(vehicle.id, vehicle.backend_id);
        } else {
          const backendId = await syncVehicleToBackend(vehicle);
          if (backendId) vehicleBackendMap.set(vehicle.id, backendId);
        }
      }

      const currentExpenses = await getExpenses();
      for (const expense of currentExpenses) {
        if (expense.synced && expense.backend_id) continue;
        const backendVehicleId = vehicleBackendMap.get(expense.vehicle_id);
        if (!backendVehicleId) continue;

        const payload = {
          vehicle_id: backendVehicleId,
          title: expense.title,
          category: expense.category,
          amount: expense.amount,
          date: expense.date,
          odometer: expense.odometer,
          notes: expense.notes,
        };

        const remote = expense.backend_id
          ? await apiUpdateExpense(expense.backend_id, payload)
          : await apiCreateExpense(payload);

        if (remote?.id) {
          await markRecordSynced('expenses', expense.id, remote.id);
        }
      }

      const currentReminders = await getReminders();
      for (const reminder of currentReminders) {
        if (reminder.synced && reminder.backend_id) continue;
        const backendVehicleId = vehicleBackendMap.get(reminder.vehicle_id);
        if (!backendVehicleId) continue;

        const payload = {
          vehicle_id: backendVehicleId,
          title: reminder.title,
          due_date: reminder.due_date,
          due_odometer: reminder.due_odometer,
          repeat_interval: reminder.repeat_interval,
          notes: reminder.notes,
          is_completed: reminder.is_completed,
        };

        const remote = reminder.backend_id
          ? await apiUpdateReminder(reminder.backend_id, payload)
          : await apiCreateReminder(payload);

        if (remote?.id) {
          await markRecordSynced('reminders', reminder.id, remote.id);
        }
      }

      const [vehicles, expenses, reminders] = await Promise.all([
        getVehicles(),
        getExpenses(),
        getReminders(),
      ]);
      set({ vehicles, expenses, reminders, syncStatus: 'synced' });
    } catch {
      set({ syncStatus: 'offline' });
    }
  },

  // Set the active vehicle filter (null shows all vehicles)
  setSelectedVehicleId: (vehicleId) => {
    set({ selectedVehicleId: vehicleId });
  },

  // Set the active expense category filter
  setSelectedCategory: (category) => {
    set({ selectedCategory: category || 'All' });
  },

  // Add a new vehicle locally and sync it to the backend
  addVehicle: async (vehicleData) => {
    const created = await insertVehicle(vehicleData);
    try {
      await syncVehicleToBackend(created);
    } catch {
      // Kept locally with synced=0 and retried on next sync
    }
    const vehicles = await getVehicles();
    set({ vehicles });
    return vehicles.find((v) => v.id === created.id) || created;
  },

  // Update an existing vehicle locally and sync changes to the backend
  editVehicle: async (id, vehicleData) => {
    const updated = await dbUpdateVehicle(id, vehicleData);
    try {
      await syncVehicleToBackend(updated);
    } catch {
      // Retried on next sync
    }
    const [vehicles, expenses, reminders] = await Promise.all([
      getVehicles(),
      getExpenses(),
      getReminders(),
    ]);
    set({ vehicles, expenses, reminders });
    return updated;
  },

  // Quickly update a vehicle's odometer reading from the Garage screen
  updateVehicleOdometer: async (id, nextOdometer) => {
    const target = get().vehicles.find((v) => v.id === id);
    if (!target) return null;
    return get().editVehicle(id, {
      ...target,
      odometer: Number(nextOdometer) || 0,
    });
  },

  // Delete a vehicle locally, cancel its notifications, and delete it on the backend
  removeVehicle: async (id) => {
    const existing = get().vehicles.find((v) => v.id === id);
    const vehicleReminders = get().reminders.filter((r) => r.vehicle_id === id);
    await Promise.all(
      vehicleReminders.map((r) => cancelReminderNotification(r.notification_id))
    );
    await dbDeleteVehicle(id);
    if (existing?.backend_id) {
      apiDeleteVehicle(existing.backend_id).catch(() => {});
    }
    set((state) => ({
      vehicles: state.vehicles.filter((v) => v.id !== id),
      expenses: state.expenses.filter((e) => e.vehicle_id !== id),
      reminders: state.reminders.filter((r) => r.vehicle_id !== id),
      selectedVehicleId: state.selectedVehicleId === id ? null : state.selectedVehicleId,
    }));
  },

  // Add a new expense locally, update vehicle odometer if higher, and store it in the backend
  addExpense: async (expenseData) => {
    const created = await insertExpense(expenseData);
    const expenseOdometer = Number(expenseData.odometer);
    const targetVehicle = get().vehicles.find((v) => v.id === Number(expenseData.vehicle_id));

    if (
      targetVehicle &&
      Number.isFinite(expenseOdometer) &&
      expenseOdometer > (Number(targetVehicle.odometer) || 0)
    ) {
      await dbUpdateVehicle(targetVehicle.id, {
        ...targetVehicle,
        odometer: expenseOdometer,
      });
    }

    try {
      const backendVehicleId = await syncVehicleToBackend(targetVehicle);
      if (backendVehicleId) {
        const remote = await apiCreateExpense({
          vehicle_id: backendVehicleId,
          title: created.title,
          category: created.category,
          amount: created.amount,
          date: created.date,
          odometer: created.odometer,
          notes: created.notes,
        });
        if (remote?.id) {
          await markRecordSynced('expenses', created.id, remote.id);
        }
      }
    } catch {
      // Stored locally in expo-sqlite and synced on next connection
    }

    const [vehicles, expenses] = await Promise.all([getVehicles(), getExpenses()]);
    set({ vehicles, expenses });
    return expenses.find((e) => e.id === created.id) || created;
  },

  // Update an existing expense locally and sync changes to the backend
  editExpense: async (id, expenseData) => {
    const updated = await dbUpdateExpense(id, expenseData);
    try {
      const targetVehicle = get().vehicles.find((v) => v.id === Number(expenseData.vehicle_id));
      const backendVehicleId = await syncVehicleToBackend(targetVehicle);
      if (backendVehicleId) {
        const payload = {
          vehicle_id: backendVehicleId,
          title: updated.title,
          category: updated.category,
          amount: updated.amount,
          date: updated.date,
          odometer: updated.odometer,
          notes: updated.notes,
        };
        const remote = updated.backend_id
          ? await apiUpdateExpense(updated.backend_id, payload)
          : await apiCreateExpense(payload);
        if (remote?.id) {
          await markRecordSynced('expenses', updated.id, remote.id);
        }
      }
    } catch {
      // Retried on next sync
    }
    const expenses = await getExpenses();
    set({ expenses });
    return expenses.find((e) => e.id === id) || updated;
  },

  // Delete an expense locally and from the backend
  removeExpense: async (id) => {
    const existing = get().expenses.find((e) => e.id === id);
    await dbDeleteExpense(id);
    if (existing?.backend_id) {
      apiDeleteExpense(existing.backend_id).catch(() => {});
    }
    set((state) => ({
      expenses: state.expenses.filter((e) => e.id !== id),
    }));
  },

  // Add a new reminder, schedule local notification, and sync to the backend
  addReminder: async (reminderData) => {
    const vehicle = get().vehicles.find((v) => v.id === Number(reminderData.vehicle_id));
    const created = await insertReminder(reminderData);
    const notificationId = await scheduleReminderNotification(created, vehicle?.name);

    if (notificationId) {
      await dbUpdateReminder(created.id, {
        ...created,
        notification_id: notificationId,
      });
    }

    try {
      const backendVehicleId = await syncVehicleToBackend(vehicle);
      if (backendVehicleId) {
        const remote = await apiCreateReminder({
          vehicle_id: backendVehicleId,
          title: created.title,
          due_date: created.due_date,
          due_odometer: created.due_odometer,
          repeat_interval: created.repeat_interval,
          notes: created.notes,
          is_completed: created.is_completed,
        });
        if (remote?.id) {
          await markRecordSynced('reminders', created.id, remote.id);
        }
      }
    } catch {
      // Retried on next sync
    }

    const reminders = await getReminders();
    set({ reminders });
    return reminders.find((r) => r.id === created.id) || created;
  },

  // Update an existing reminder, reschedule notification, and sync to the backend
  editReminder: async (id, reminderData) => {
    const existing = get().reminders.find((r) => r.id === id);
    if (existing?.notification_id) {
      await cancelReminderNotification(existing.notification_id);
    }

    const vehicle = get().vehicles.find((v) => v.id === Number(reminderData.vehicle_id));
    const updated = await dbUpdateReminder(id, {
      ...reminderData,
      notification_id: null,
    });

    if (!updated.is_completed) {
      const notificationId = await scheduleReminderNotification(updated, vehicle?.name);
      if (notificationId) {
        await dbUpdateReminder(id, {
          ...updated,
          notification_id: notificationId,
        });
      }
    }

    try {
      const backendVehicleId = await syncVehicleToBackend(vehicle);
      if (backendVehicleId) {
        const payload = {
          vehicle_id: backendVehicleId,
          title: updated.title,
          due_date: updated.due_date,
          due_odometer: updated.due_odometer,
          repeat_interval: updated.repeat_interval,
          notes: updated.notes,
          is_completed: updated.is_completed,
        };
        const remote = updated.backend_id
          ? await apiUpdateReminder(updated.backend_id, payload)
          : await apiCreateReminder(payload);
        if (remote?.id) {
          await markRecordSynced('reminders', updated.id, remote.id);
        }
      }
    } catch {
      // Retried on next sync
    }

    const reminders = await getReminders();
    set({ reminders });
    return reminders.find((r) => r.id === id) || updated;
  },

  // Snooze a pending reminder forward by a number of days from today or its current due date
  snoozeReminder: async (id, days = 7) => {
    const existing = get().reminders.find((r) => r.id === id);
    if (!existing || existing.is_completed) return null;

    const currentDue = parseISODate(existing.due_date);
    const baseDate = currentDue && currentDue > new Date() ? currentDue : new Date();
    baseDate.setDate(baseDate.getDate() + days);

    const nextDueISO = `${baseDate.getFullYear()}-${String(
      baseDate.getMonth() + 1
    ).padStart(2, '0')}-${String(baseDate.getDate()).padStart(2, '0')}`;

    return get().editReminder(id, {
      ...existing,
      due_date: nextDueISO,
      is_completed: 0,
    });
  },

  // Mark a pending reminder as completed permanently (cannot be undone once done)
  toggleReminder: async (id) => {
    const existing = get().reminders.find((r) => r.id === id);
    if (!existing) return null;
    if (existing.is_completed) return true;

    await cancelReminderNotification(existing.notification_id);
    const updated = await setReminderCompleted(id, true, null);

    try {
      const vehicle = get().vehicles.find((v) => v.id === existing.vehicle_id);
      const backendVehicleId = await syncVehicleToBackend(vehicle);
      if (backendVehicleId && updated) {
        const payload = {
          vehicle_id: backendVehicleId,
          title: updated.title,
          due_date: updated.due_date,
          due_odometer: updated.due_odometer,
          repeat_interval: updated.repeat_interval,
          notes: updated.notes,
          is_completed: 1,
        };
        const remote = updated.backend_id
          ? await apiUpdateReminder(updated.backend_id, payload)
          : await apiCreateReminder(payload);
        if (remote?.id) {
          await markRecordSynced('reminders', updated.id, remote.id);
        }
      }
    } catch {
      // Retried on next sync
    }

    const reminders = await getReminders();
    set({ reminders });
    return true;
  },

  // Delete a reminder locally, cancel its notification, and remove it from the backend
  removeReminder: async (id) => {
    const existing = get().reminders.find((r) => r.id === id);
    if (existing?.notification_id) {
      await cancelReminderNotification(existing.notification_id);
    }
    await dbDeleteReminder(id);
    if (existing?.backend_id) {
      apiDeleteReminder(existing.backend_id).catch(() => {});
    }
    set((state) => ({
      reminders: state.reminders.filter((r) => r.id !== id),
    }));
  },
}));

export default useStore;
