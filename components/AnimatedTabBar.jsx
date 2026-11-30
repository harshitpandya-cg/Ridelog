import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import useStore from '../store/useStore';
import { COLORS, SHADOWS } from '../constants/theme';
import { getReminderStatus } from '../utils/helpers';

// Animated single tab button inside the floating dock
function TabDockItem({ route, isFocused, options, badgeCount, onPress, onLongPress }) {
  const scaleAnim = useRef(new Animated.Value(isFocused ? 1 : 0.94)).current;

  useEffect(() => {
    Animated.spring(scaleAnim, {
      toValue: isFocused ? 1 : 0.94,
      friction: 6,
      tension: 120,
      useNativeDriver: true,
    }).start();
  }, [isFocused, scaleAnim]);

  const label =
    options.tabBarLabel !== undefined
      ? options.tabBarLabel
      : options.title !== undefined
      ? options.title
      : route.name;

  const iconColor = isFocused ? COLORS.brandBlue : COLORS.textMuted;

  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityState={isFocused ? { selected: true } : {}}
      onPress={onPress}
      onLongPress={onLongPress}
      style={styles.tabTouch}
      activeOpacity={0.75}
    >
      <Animated.View
        style={[
          styles.tabInner,
          isFocused && styles.tabInnerActive,
          { transform: [{ scale: scaleAnim }] },
        ]}
      >
        <View style={styles.iconWrap}>
          {options.tabBarIcon
            ? options.tabBarIcon({ color: iconColor, size: 22, focused: isFocused })
            : null}
          {badgeCount > 0 ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>
                {badgeCount > 9 ? '9+' : badgeCount}
              </Text>
            </View>
          ) : null}
        </View>
        <Text
          style={[styles.tabLabel, isFocused && styles.tabLabelActive]}
          numberOfLines={1}
        >
          {label}
        </Text>
      </Animated.View>
    </TouchableOpacity>
  );
}

// Floating interactive bottom tab bar with spring active pills, live reminder badge, and center quick-add sheet
export default function AnimatedTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  navigation,
  insets,
}) {
  const router = useRouter();
  const reminders = useStore((stateStore) => stateStore.reminders);
  const selectedVehicleId = useStore((stateStore) => stateStore.selectedVehicleId);
  const [menuOpen, setMenuOpen] = useState(false);

  const fabScale = useRef(new Animated.Value(1)).current;
  const sheetAnim = useRef(new Animated.Value(0)).current;

  // Count urgent reminders (overdue or due soon) for the Reminders tab badge
  const urgentCount = useMemo(() => {
    return reminders.filter((r) => {
      if (r.is_completed) return false;
      const status = getReminderStatus(r);
      return status.isOverdue || status.isDueSoon;
    }).length;
  }, [reminders]);

  // Animate quick-add bottom sheet open and closed
  useEffect(() => {
    Animated.spring(sheetAnim, {
      toValue: menuOpen ? 1 : 0,
      friction: 8,
      tension: 80,
      useNativeDriver: true,
    }).start();
  }, [menuOpen, sheetAnim]);

  // Open the quick-add sheet with a tactile spring bounce
  const handleCenterPress = () => {
    Animated.sequence([
      Animated.timing(fabScale, {
        toValue: 0.88,
        duration: 80,
        useNativeDriver: true,
      }),
      Animated.spring(fabScale, {
        toValue: 1,
        friction: 5,
        useNativeDriver: true,
      }),
    ]).start();
    setMenuOpen(true);
  };

  // Navigate to the Add/Edit form for the chosen quick action
  const handleQuickCreate = (type) => {
    setMenuOpen(false);
    router.push({
      pathname: '/add-edit',
      params: {
        type,
        vehicleId: selectedVehicleId ? String(selectedVehicleId) : '',
      },
    });
  };

  const leftRoutes = state.routes.slice(0, 2);
  const rightRoutes = state.routes.slice(2, 4);

  // Render a single route tab button
  const renderRouteTab = (route) => {
    const index = state.routes.indexOf(route);
    const isFocused = state.index === index;
    const { options } = descriptors[route.key];
    const eventEmitter = emitter || navigation;

    const onPress = () => {
      const event = eventEmitter?.emit?.({
        type: 'tabPress',
        target: route.key,
        canPreventDefault: true,
      });
      if (!isFocused && !event?.defaultPrevented) {
        if (typeof navigateToTab === 'function') {
          navigateToTab(route.key);
        } else if (navigation?.navigate) {
          navigation.navigate(route.name);
        } else {
          router.navigate(route.name === 'index' ? '/(tabs)' : `/(tabs)/${route.name}`);
        }
      }
    };

    const onLongPress = () => {
      eventEmitter?.emit?.({
        type: 'tabLongPress',
        target: route.key,
      });
    };

    return (
      <TabDockItem
        key={route.key}
        route={route}
        isFocused={isFocused}
        options={options}
        badgeCount={route.name === 'reminders' ? urgentCount : 0}
        onPress={onPress}
        onLongPress={onLongPress}
      />
    );
  };

  const sheetTranslateY = sheetAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [220, 0],
  });

  return (
    <>
      <View
        style={[
          styles.dockWrapper,
          { paddingBottom: Math.max(insets?.bottom || 0, 12) },
        ]}
        pointerEvents="box-none"
      >
        <View style={[styles.dock, SHADOWS.elevated]}>
          {leftRoutes.map(renderRouteTab)}

          {/* Center tactile Quick Add button */}
          <TouchableOpacity
            onPress={handleCenterPress}
            activeOpacity={0.85}
            style={styles.centerSlot}
          >
            <Animated.View
              style={[
                styles.centerBtn,
                SHADOWS.elevated,
                { transform: [{ scale: fabScale }] },
              ]}
            >
              <MaterialCommunityIcons
                name="plus"
                size={26}
                color={COLORS.white}
              />
            </Animated.View>
          </TouchableOpacity>

          {rightRoutes.map(renderRouteTab)}
        </View>
      </View>

      {/* Interactive Quick Add Action Sheet */}
      <Modal
        visible={menuOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuOpen(false)}
      >
        <Pressable
          style={styles.backdrop}
          onPress={() => setMenuOpen(false)}
        >
          <Animated.View
            style={[
              styles.sheet,
              SHADOWS.elevated,
              { transform: [{ translateY: sheetTranslateY }] },
            ]}
          >
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Quick Action</Text>
              <TouchableOpacity
                onPress={() => setMenuOpen(false)}
                style={styles.closeBtn}
              >
                <MaterialCommunityIcons
                  name="close"
                  size={18}
                  color={COLORS.textMuted}
                />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.sheetAction}
              onPress={() => handleQuickCreate('expense')}
              activeOpacity={0.78}
            >
              <View style={[styles.sheetIcon, { backgroundColor: COLORS.primaryLight }]}>
                <MaterialCommunityIcons
                  name="receipt-text"
                  size={22}
                  color={COLORS.brandBlue}
                />
              </View>
              <View style={styles.sheetActionText}>
                <Text style={styles.sheetActionTitle}>Log Expense</Text>
                <Text style={styles.sheetActionSub}>
                  Fuel, maintenance, repairs, or insurance
                </Text>
              </View>
              <MaterialCommunityIcons
                name="arrow-right"
                size={18}
                color={COLORS.textMuted}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.sheetAction}
              onPress={() => handleQuickCreate('reminder')}
              activeOpacity={0.78}
            >
              <View style={[styles.sheetIcon, { backgroundColor: COLORS.warningLight }]}>
                <MaterialCommunityIcons
                  name="bell-plus"
                  size={22}
                  color={COLORS.warning}
                />
              </View>
              <View style={styles.sheetActionText}>
                <Text style={styles.sheetActionTitle}>Schedule Reminder</Text>
                <Text style={styles.sheetActionSub}>
                  Get notified for upcoming service intervals
                </Text>
              </View>
              <MaterialCommunityIcons
                name="arrow-right"
                size={18}
                color={COLORS.textMuted}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.sheetAction, { marginBottom: 0 }]}
              onPress={() => handleQuickCreate('vehicle')}
              activeOpacity={0.78}
            >
              <View style={[styles.sheetIcon, { backgroundColor: COLORS.successLight }]}>
                <MaterialCommunityIcons
                  name="car"
                  size={22}
                  color={COLORS.success}
                />
              </View>
              <View style={styles.sheetActionText}>
                <Text style={styles.sheetActionTitle}>Add Vehicle</Text>
                <Text style={styles.sheetActionSub}>
                  Register a car, bike, or EV to your garage
                </Text>
              </View>
              <MaterialCommunityIcons
                name="arrow-right"
                size={18}
                color={COLORS.textMuted}
              />
            </TouchableOpacity>
          </Animated.View>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  dockWrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 14,
    paddingBottom: 12,
    backgroundColor: 'transparent',
  },
  dock: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 26,
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tabTouch: {
    flex: 1,
    alignItems: 'center',
  },
  tabInner: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 18,
    width: '100%',
  },
  tabInnerActive: {
    backgroundColor: COLORS.primaryLight,
  },
  iconWrap: {
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -9,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: COLORS.danger,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: COLORS.card,
  },
  badgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: COLORS.white,
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.textMuted,
    marginTop: 2,
  },
  tabLabelActive: {
    color: COLORS.brandBlue,
    fontWeight: '800',
  },
  centerSlot: {
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.brandBlue,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -12,
    borderWidth: 3,
    borderColor: COLORS.background,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
    padding: 16,
  },
  sheet: {
    backgroundColor: COLORS.card,
    borderRadius: 24,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  sheetTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.text,
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetAction: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: 16,
    padding: 13,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sheetIcon: {
    width: 44,
    height: 44,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  sheetActionText: {
    flex: 1,
  },
  sheetActionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
  },
  sheetActionSub: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
});
