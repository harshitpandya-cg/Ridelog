import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const SESSION_KEY = 'rydex_auth_session_v1';
const BIOMETRIC_KEY = 'rydex_biometric_enabled_v1';

// Save JWT token and user profile securely so the user stays signed in across launches
export async function saveAuthSession(session) {
  const payload = JSON.stringify(session);
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(SESSION_KEY, payload);
    }
    return;
  }
  await SecureStore.setItemAsync(SESSION_KEY, payload);
}

// Read the persisted JWT session if the user has already signed in
export async function loadAuthSession() {
  try {
    let raw = null;
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.localStorage) {
        raw = window.localStorage.getItem(SESSION_KEY);
      }
    } else {
      raw = await SecureStore.getItemAsync(SESSION_KEY);
    }
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.token && parsed?.user ? parsed : null;
  } catch {
    return null;
  }
}

// Clear the persisted JWT session when the user signs out
export async function clearAuthSession() {
  try {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(SESSION_KEY);
      }
      return;
    }
    await SecureStore.deleteItemAsync(SESSION_KEY);
  } catch {
    // Ignore storage cleanup errors
  }
}

// Persist the user's preference for biometric app unlock
export async function saveBiometricEnabled(enabled) {
  const value = enabled ? 'true' : 'false';
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(BIOMETRIC_KEY, value);
    }
    return;
  }
  await SecureStore.setItemAsync(BIOMETRIC_KEY, value);
}

// Load whether biometric app unlock is enabled
export async function loadBiometricEnabled() {
  try {
    let raw = null;
    if (Platform.OS === 'web') {
      return false;
    }
    raw = await SecureStore.getItemAsync(BIOMETRIC_KEY);
    return raw === 'true';
  } catch {
    return false;
  }
}
