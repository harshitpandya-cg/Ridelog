import React from 'react';
import { Redirect } from 'expo-router';
import useStore from '../store/useStore';

// Entry route routing authenticated users straight to Dashboard and new users to Sign In
export default function EntryScreen() {
  const isAuthenticated = useStore((state) => state.isAuthenticated);
  return <Redirect href={isAuthenticated ? '/(tabs)' : '/(auth)/login'} />;
}
