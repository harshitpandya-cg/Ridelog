import React, { useEffect, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import useStore from '../store/useStore';
import { COLORS, SHADOWS } from '../constants/theme';
import { formatCurrency } from '../utils/helpers';
import { isBiometricAvailable } from '../utils/biometrics';

// Build 1-2 character uppercase initials from a user's display name
function getInitials(name) {
  const parts = String(name || 'R')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

// Profile screen displaying account info, biometric app lock toggle, sync controls, and sign-out
export default function ProfileScreen() {
  const router = useRouter();
  const user = useStore((state) => state.user);
  const vehicles = useStore((state) => state.vehicles);
  const expenses = useStore((state) => state.expenses);
  const reminders = useStore((state) => state.reminders);
  const syncStatus = useStore((state) => state.syncStatus);
  const syncPending = useStore((state) => state.syncPending);
  const biometricEnabled = useStore((state) => state.biometricEnabled);
  const setBiometricLock = useStore((state) => state.setBiometricLock);
  const logout = useStore((state) => state.logout);

  const [biometricSupported, setBiometricSupported] = useState(false);

  useEffect(() => {
    isBiometricAvailable().then(setBiometricSupported);
  }, []);

  const totalSpent = expenses.reduce(
    (sum, item) => sum + (Number(item.amount) || 0),
    0
  );

  // Toggle biometric lock after verifying hardware enrollment
  const handleToggleBiometric = async (nextValue) => {
    if (nextValue && !biometricSupported) {
      Alert.alert(
        'Biometrics Unavailable',
        'Set up Fingerprint or Face ID in your device settings first.'
      );
      return;
    }
    const ok = await setBiometricLock(nextValue, nextValue);
    if (!ok && nextValue) {
      Alert.alert(
        'Verification Cancelled',
        'Biometric lock was not enabled.'
      );
    }
  };

  // Confirm sign-out and clear persisted JWT session
  const confirmLogout = () => {
    Alert.alert(
      'Sign Out',
      'You will need to sign in again next time you open Rydex. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            await logout();
            router.replace('/(auth)/login');
          },
        },
      ]
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: 'Profile' }} />

      {/* Profile Header Card */}
      <View style={[styles.profileCard, SHADOWS.elevated]}>
        <View style={styles.avatarCircle}>
          <Text style={styles.avatarText}>{getInitials(user?.name)}</Text>
        </View>
        <Text style={styles.userName}>{user?.name || 'Rydex Driver'}</Text>
        <Text style={styles.userEmail}>{user?.email || 'Signed in'}</Text>

        <View style={styles.sessionPill}>
          <MaterialCommunityIcons
            name="shield-lock-outline"
            size={14}
            color="#34D399"
          />
          <Text style={styles.sessionText}>JWT Session Active • Auto Sign-In</Text>
        </View>
      </View>

      {/* Account Garage Stats */}
      <View style={[styles.statsCard, SHADOWS.card]}>
        <View style={styles.statCol}>
          <Text style={styles.statValue}>{vehicles.length}</Text>
          <Text style={styles.statLabel}>Vehicles</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.statCol}>
          <Text style={styles.statValue}>{expenses.length}</Text>
          <Text style={styles.statLabel}>Expenses</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.statCol}>
          <Text style={styles.statValue}>{reminders.length}</Text>
          <Text style={styles.statLabel}>Reminders</Text>
        </View>
      </View>

      {/* Biometric App Lock Setting */}
      <View style={[styles.bioCard, SHADOWS.card]}>
        <View style={styles.bioLeft}>
          <View style={styles.bioIconWrap}>
            <MaterialCommunityIcons
              name="fingerprint"
              size={22}
              color={COLORS.brandBlue}
            />
          </View>
          <View style={styles.bioTextWrap}>
            <Text style={styles.bioTitle}>Biometric Unlock</Text>
            <Text style={styles.bioSub}>
              {biometricSupported
                ? 'Require Fingerprint / Face ID on app launch'
                : 'Not available on this device or browser'}
            </Text>
          </View>
        </View>
        <Switch
          value={biometricEnabled}
          onValueChange={handleToggleBiometric}
          disabled={!biometricSupported && !biometricEnabled}
          trackColor={{ false: COLORS.surfaceMuted, true: COLORS.primaryLight }}
          thumbColor={biometricEnabled ? COLORS.brandBlue : COLORS.textMuted}
        />
      </View>

      <View style={[styles.infoCard, SHADOWS.card]}>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Lifetime Spend</Text>
          <Text style={styles.infoValue}>{formatCurrency(totalSpent)}</Text>
        </View>
        <View style={styles.rowSeparator} />
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Backend Sync</Text>
          <Text style={[styles.infoValue, { color: COLORS.brandBlue }]}>
            {syncStatus === 'synced'
              ? 'Up to date'
              : syncStatus === 'syncing'
              ? 'Syncing...'
              : 'Tap below to sync'}
          </Text>
        </View>
      </View>

      <TouchableOpacity
        style={[styles.syncBtn, SHADOWS.card]}
        onPress={() => syncPending()}
        activeOpacity={0.8}
      >
        <MaterialCommunityIcons
          name="cloud-sync"
          size={20}
          color={COLORS.brandBlue}
        />
        <Text style={styles.syncBtnText}>Sync Data to Backend Now</Text>
        <MaterialCommunityIcons
          name="chevron-right"
          size={20}
          color={COLORS.textMuted}
        />
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.logoutBtn, SHADOWS.card]}
        onPress={confirmLogout}
        activeOpacity={0.8}
      >
        <MaterialCommunityIcons
          name="logout"
          size={20}
          color={COLORS.danger}
        />
        <Text style={styles.logoutBtnText}>Sign Out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    padding: 16,
    paddingBottom: 36,
  },
  profileCard: {
    backgroundColor: COLORS.primaryMid,
    borderRadius: 22,
    padding: 22,
    alignItems: 'center',
    marginBottom: 14,
  },
  avatarCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: COLORS.brandBlue,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#38BDF8',
    marginBottom: 12,
  },
  avatarText: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.white,
  },
  userName: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.white,
  },
  userEmail: {
    fontSize: 13,
    color: '#94A3B8',
    marginTop: 3,
  },
  sessionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.09)',
  },
  sessionText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#E2E8F0',
  },
  statsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 18,
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
  },
  statCol: {
    flex: 1,
    alignItems: 'center',
  },
  divider: {
    width: 1,
    height: 30,
    backgroundColor: COLORS.border,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.text,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textMuted,
    marginTop: 2,
    textTransform: 'uppercase',
  },
  bioCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
  },
  bioLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    marginRight: 8,
  },
  bioIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bioTextWrap: {
    flex: 1,
  },
  bioTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  bioSub: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  infoCard: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 13,
  },
  rowSeparator: {
    height: 1,
    backgroundColor: COLORS.border,
  },
  infoLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
  },
  syncBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
  },
  syncBtnText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.dangerLight,
    borderRadius: 16,
    padding: 15,
    borderWidth: 1,
    borderColor: 'rgba(225, 29, 72, 0.25)',
  },
  logoutBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.danger,
  },
});
