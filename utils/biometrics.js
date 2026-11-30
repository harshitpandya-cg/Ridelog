import { Platform } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';

// Check if the device has biometric hardware and enrolled fingerprints or face data
export async function isBiometricAvailable() {
  try {
    if (Platform.OS === 'web') {
      return false;
    }
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    if (!hasHardware) return false;
    return await LocalAuthentication.isEnrolledAsync();
  } catch {
    return false;
  }
}

// Prompt the user for Fingerprint, Face ID, or device fallback authentication
export async function promptBiometricUnlock(
  promptMessage = 'Unlock Rydex Garage'
) {
  try {
    if (Platform.OS === 'web') {
      return { success: true };
    }
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage,
      fallbackLabel: 'Use Device Passcode',
      cancelLabel: 'Cancel',
      disableDeviceFallback: false,
    });
    return result;
  } catch (error) {
    return {
      success: false,
      error: error?.message || 'Biometric authentication failed.',
    };
  }
}
