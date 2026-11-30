import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import RydexLogo from './RydexLogo';
import { COLORS } from '../constants/theme';

// Obsidian-black biometric lock screen protecting saved JWT sessions on app reopen
export default function BiometricLockScreen({
  userName,
  onUnlock,
  onUsePassword,
}) {
  const [errorText, setErrorText] = useState('');
  const [isPrompting, setIsPrompting] = useState(false);
  const promptedOnceRef = useRef(false);

  // Trigger native Fingerprint / Face ID prompt and handle failure feedback
  const handlePrompt = async () => {
    if (isPrompting) return;
    setErrorText('');
    setIsPrompting(true);
    try {
      const ok = await onUnlock();
      if (!ok) {
        setErrorText('Biometric check cancelled or did not match. Try again.');
      }
    } finally {
      setIsPrompting(false);
    }
  };

  // Automatically prompt once when the lock screen appears
  useEffect(() => {
    if (promptedOnceRef.current) return;
    promptedOnceRef.current = true;
    handlePrompt();
  }, []);

  return (
    <View style={styles.container}>
      <RydexLogo size={140} bgColor={COLORS.splashBg} showWordmark />

      <Text style={styles.greeting}>
        Welcome back{userName ? `, ${userName.split(' ')[0]}` : ''}
      </Text>
      <Text style={styles.subtitle}>
        Verify with Fingerprint or Face ID to open your garage
      </Text>

      {errorText ? <Text style={styles.errorText}>{errorText}</Text> : null}

      <TouchableOpacity
        style={styles.unlockBtn}
        onPress={handlePrompt}
        disabled={isPrompting}
        activeOpacity={0.85}
      >
        <MaterialCommunityIcons name="fingerprint" size={24} color="#050811" />
        <Text style={styles.unlockBtnText}>
          {isPrompting ? 'Verifying...' : 'Unlock with Biometrics'}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.fallbackBtn}
        onPress={onUsePassword}
        activeOpacity={0.75}
      >
        <Text style={styles.fallbackText}>Sign in with Password Instead</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.splashBg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  greeting: {
    marginTop: 22,
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.white,
    textAlign: 'center',
  },
  subtitle: {
    marginTop: 6,
    fontSize: 13,
    color: '#94A3B8',
    textAlign: 'center',
    marginBottom: 24,
  },
  errorText: {
    fontSize: 13,
    color: '#FB7185',
    textAlign: 'center',
    marginBottom: 14,
  },
  unlockBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#22D3EE',
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 24,
    width: '100%',
    maxWidth: 320,
  },
  unlockBtnText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#050811',
  },
  fallbackBtn: {
    marginTop: 18,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  fallbackText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#94A3B8',
  },
});
