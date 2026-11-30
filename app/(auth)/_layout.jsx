import React from 'react';
import { Redirect, Stack } from 'expo-router';
import useStore from '../../store/useStore';
import { COLORS } from '../../constants/theme';

// Obsidian-black authentication stack redirecting into tabs once signed in
export default function AuthLayout() {
  const isAuthenticated = useStore((state) => state.isAuthenticated);

  if (isAuthenticated) {
    return <Redirect href="/(tabs)" />;
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: COLORS.splashBg },
      }}
    >
      <Stack.Screen name="login" />
      <Stack.Screen name="register" />
    </Stack>
  );
}
