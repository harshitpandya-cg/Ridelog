import { Platform } from 'react-native';
import Constants from 'expo-constants';

const REQUEST_TIMEOUT_MS = 4000;

let authToken = null;

// Store the active JWT token for authenticated backend requests
export function setApiAuthToken(token) {
  authToken = token || null;
}

// Resolve the backend API base URL automatically from Expo dev host or env config
export function getApiBaseUrl() {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL.replace(/\/+$/, '');
  }

  const hostUri =
    Constants.expoConfig?.hostUri ||
    Constants.manifest2?.extra?.expoGo?.debuggerHost ||
    '';

  if (hostUri) {
    const host = hostUri.split(':')[0];
    if (host && host !== 'localhost' && host !== '127.0.0.1') {
      return `http://${host}:4005/api`;
    }
  }

  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:4005/api';
  }

  return 'http://localhost:4005/api';
}

// Perform a JSON HTTP request with Bearer token and short timeout so offline usage never blocks
async function requestJson(path, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const headers = {
      'Content-Type': 'application/json',
      ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      ...(options.headers || {}),
    };

    const response = await fetch(`${getApiBaseUrl()}${path}`, {
      ...options,
      headers,
      signal: controller.signal,
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const err = new Error(
        data.error || `Request failed with status ${response.status}`
      );
      err.status = response.status;
      throw err;
    }
    return data;
  } finally {
    clearTimeout(timer);
  }
}

// Register a new user account and receive a JWT token
export async function apiRegister({ name, email, password }) {
  return requestJson('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ name, email, password }),
  });
}

// Sign in an existing user with email and password and receive a JWT token
export async function apiLogin({ email, password }) {
  return requestJson('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

// Fetch the currently authenticated user profile to verify the stored JWT token
export async function apiFetchMe() {
  const data = await requestJson('/auth/me');
  return data.user;
}

// Check if the backend API server is reachable
export async function checkBackendHealth() {
  try {
    const res = await requestJson('/health');
    return Boolean(res?.ok);
  } catch {
    return false;
  }
}

// Create a vehicle on the backend server
export async function apiCreateVehicle(vehicle) {
  const data = await requestJson('/vehicles', {
    method: 'POST',
    body: JSON.stringify(vehicle),
  });
  return data.vehicle;
}

// Update an existing vehicle on the backend server
export async function apiUpdateVehicle(backendId, vehicle) {
  const data = await requestJson(`/vehicles/${backendId}`, {
    method: 'PUT',
    body: JSON.stringify(vehicle),
  });
  return data.vehicle;
}

// Delete a vehicle from the backend server
export async function apiDeleteVehicle(backendId) {
  return requestJson(`/vehicles/${backendId}`, { method: 'DELETE' });
}

// Create an expense on the backend server
export async function apiCreateExpense(expense) {
  const data = await requestJson('/expenses', {
    method: 'POST',
    body: JSON.stringify(expense),
  });
  return data.expense;
}

// Update an existing expense on the backend server
export async function apiUpdateExpense(backendId, expense) {
  const data = await requestJson(`/expenses/${backendId}`, {
    method: 'PUT',
    body: JSON.stringify(expense),
  });
  return data.expense;
}

// Delete an expense from the backend server
export async function apiDeleteExpense(backendId) {
  return requestJson(`/expenses/${backendId}`, { method: 'DELETE' });
}

// Create a reminder on the backend server
export async function apiCreateReminder(reminder) {
  const data = await requestJson('/reminders', {
    method: 'POST',
    body: JSON.stringify(reminder),
  });
  return data.reminder;
}

// Update an existing reminder on the backend server
export async function apiUpdateReminder(backendId, reminder) {
  const data = await requestJson(`/reminders/${backendId}`, {
    method: 'PUT',
    body: JSON.stringify(reminder),
  });
  return data.reminder;
}

// Delete a reminder from the backend server
export async function apiDeleteReminder(backendId) {
  return requestJson(`/reminders/${backendId}`, { method: 'DELETE' });
}
