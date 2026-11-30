import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';

import { initDatabase } from '../database/db';
import useStore from '../store/useStore';
import { requestNotificationPermissions } from '../utils/notifications';
import { COLORS } from '../constants/theme';
import AnimatedSplashScreen from '../components/SplashScreen';
import BiometricLockScreen from '../components/BiometricLockScreen';

// Keep the native splash screen visible until database and initial state are ready
SplashScreen.preventAutoHideAsync().catch(() => {});

// Root Expo Router layout coordinating splash intro, biometric lock gate, and navigation
export default function RootLayout() {
  const [isDbReady, setIsDbReady] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const isAnimationDoneRef = useRef(false);

  const loadAll = useStore((state) => state.loadAll);
  const restoreSession = useStore((state) => state.restoreSession);
  const user = useStore((state) => state.user);
  const isAuthenticated = useStore((state) => state.isAuthenticated);
  const isBiometricLocked = useStore((state) => state.isBiometricLocked);
  const unlockWithBiometrics = useStore((state) => state.unlockWithBiometrics);
  const logout = useStore((state) => state.logout);

  // Restore saved JWT session, initialize SQLite, load records, and request notification permissions
  useEffect(() => {
    let isMounted = true;

    async function prepareApp() {
      try {
        await initDatabase();
        await restoreSession();
        await loadAll();
        await requestNotificationPermissions();
      } catch (error) {
        console.error('Startup initialization error:', error);
      } finally {
        if (isMounted) {
          setIsDbReady(true);
        }
      }
    }

    prepareApp();

    return () => {
      isMounted = false;
    };
  }, [loadAll, restoreSession]);

  // Hand off smoothly from the native splash to the animated splash once startup is ready
  useEffect(() => {
    if (!isDbReady) return;

    SplashScreen.hideAsync().catch(() => {});

    if (isAnimationDoneRef.current) {
      setShowSplash(false);
    }
  }, [isDbReady]);

  // Hide the animated splash only after both the animation and startup initialization are complete
  const handleSplashFinish = useCallback(() => {
    isAnimationDoneRef.current = true;
    if (isDbReady) {
      setShowSplash(false);
    }
  }, [isDbReady]);

  return (
    <View style={styles.root}>
      <StatusBar style="light" backgroundColor={COLORS.splashBg} />

      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: COLORS.primary },
          headerTintColor: COLORS.white,
          headerTitleStyle: { fontWeight: '700' },
          contentStyle: { backgroundColor: COLORS.background },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="add-edit" options={{ title: 'Add Item' }} />
        <Stack.Screen name="profile" options={{ title: 'Profile' }} />
      </Stack>

      {!showSplash && isAuthenticated && isBiometricLocked ? (
        <View style={styles.splashOverlay}>
          <BiometricLockScreen
            userName={user?.name}
            onUnlock={unlockWithBiometrics}
            onUsePassword={logout}
          />
        </View>
      ) : null}

      {showSplash ? (
        <View style={styles.splashOverlay}>
          <AnimatedSplashScreen onFinish={handleSplashFinish} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  splashOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 999,
    backgroundColor: COLORS.splashBg,
  },
});
