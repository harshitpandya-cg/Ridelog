import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Redirect, Tabs, useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import useStore from '../../store/useStore';
import RydexLogo from '../../components/RydexLogo';
import AnimatedTabBar from '../../components/AnimatedTabBar';
import { COLORS } from '../../constants/theme';

// Branded Rydex header featuring the floating vector logo on the left
function BrandHeaderTitle() {
  return (
    <View style={styles.brandRow}>
      <RydexLogo size={38} bgColor={COLORS.primary} />
      <Text style={styles.brandText}>
        RYDE<Text style={styles.brandAccent}>X</Text>
      </Text>
    </View>
  );
}

// Top-right profile pill button navigating to the user's Profile screen
function HeaderProfileButton() {
  const router = useRouter();
  const user = useStore((state) => state.user);

  const firstName = String(user?.name || 'Profile')
    .trim()
    .split(/\s+/)[0];
  const initial = firstName ? firstName[0].toUpperCase() : 'R';

  return (
    <TouchableOpacity
      style={styles.profilePill}
      onPress={() => router.push('/profile')}
      activeOpacity={0.78}
    >
      <View style={styles.avatarBadge}>
        <Text style={styles.avatarInitial}>{initial}</Text>
      </View>
      <Text style={styles.profileName} numberOfLines={1}>
        {firstName}
      </Text>
    </TouchableOpacity>
  );
}

// Bottom tab navigator with branded left logo, top-right profile section, and interactive dock
export default function TabsLayout() {
  const isAuthenticated = useStore((state) => state.isAuthenticated);

  if (!isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

  return (
    <Tabs
      tabBar={(props) => <AnimatedTabBar {...props} />}
      screenOptions={{
        headerStyle: {
          backgroundColor: COLORS.primary,
          elevation: 0,
          shadowOpacity: 0,
        },
        headerTintColor: COLORS.white,
        headerTitleStyle: { fontWeight: '700', fontSize: 18 },
        headerRight: () => <HeaderProfileButton />,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          headerTitle: '',
          headerLeft: () => (
            <View style={styles.headerLeftWrap}>
              <BrandHeaderTitle />
            </View>
          ),
          tabBarLabel: 'Dashboard',
          tabBarIcon: ({ color, size, focused }) => (
            <MaterialCommunityIcons
              name={focused ? 'view-dashboard' : 'view-dashboard-outline'}
              size={size}
              color={color}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="expenses"
        options={{
          title: 'Expenses',
          tabBarIcon: ({ color, size, focused }) => (
            <MaterialCommunityIcons
              name={focused ? 'receipt-text' : 'receipt-text-outline'}
              size={size}
              color={color}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="reminders"
        options={{
          title: 'Reminders',
          tabBarIcon: ({ color, size, focused }) => (
            <MaterialCommunityIcons
              name={focused ? 'bell' : 'bell-outline'}
              size={size}
              color={color}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="vehicles"
        options={{
          title: 'Garage',
          tabBarIcon: ({ color, size, focused }) => (
            <MaterialCommunityIcons
              name={focused ? 'car' : 'car-outline'}
              size={size}
              color={color}
            />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  headerLeftWrap: {
    paddingLeft: 16,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandText: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.white,
    letterSpacing: 3,
  },
  brandAccent: {
    color: '#22D3EE',
  },
  profilePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginRight: 14,
    paddingLeft: 4,
    paddingRight: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    maxWidth: 130,
  },
  avatarBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: COLORS.brandBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.white,
  },
  profileName: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.white,
  },
});
