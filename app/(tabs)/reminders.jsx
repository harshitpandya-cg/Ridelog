import React, { useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import useStore from '../../store/useStore';
import ReminderItem from '../../components/ReminderItem';
import { COLORS, SHADOWS } from '../../constants/theme';
import { getReminderStatus } from '../../utils/helpers';

// Interactive Reminders screen with tappable urgency filters, 1-tap +7d snooze, and completion toggles
export default function RemindersScreen() {
  const router = useRouter();
  const loadAll = useStore((state) => state.loadAll);
  const reminders = useStore((state) => state.reminders);
  const selectedVehicleId = useStore((state) => state.selectedVehicleId);
  const toggleReminder = useStore((state) => state.toggleReminder);
  const snoozeReminder = useStore((state) => state.snoozeReminder);
  const removeReminder = useStore((state) => state.removeReminder);

  const [statusFilter, setStatusFilter] = useState('Pending');
  const [urgencyFilter, setUrgencyFilter] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  // Pull-to-refresh handler reloading reminders
  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await loadAll();
    } finally {
      setRefreshing(false);
    }
  };

  // Filter reminders by selected vehicle first
  const vehicleReminders = useMemo(() => {
    if (selectedVehicleId === null) return reminders;
    return reminders.filter((item) => item.vehicle_id === selectedVehicleId);
  }, [reminders, selectedVehicleId]);

  // Compute urgency counts for the interactive summary strip
  const counts = useMemo(() => {
    let overdue = 0;
    let dueSoon = 0;
    let completed = 0;
    let pending = 0;

    for (const item of vehicleReminders) {
      if (item.is_completed) {
        completed += 1;
      } else {
        pending += 1;
        const status = getReminderStatus(item);
        if (status.isOverdue) overdue += 1;
        else if (status.isDueSoon) dueSoon += 1;
      }
    }

    return { overdue, dueSoon, completed, pending, total: vehicleReminders.length };
  }, [vehicleReminders]);

  // Apply completion tab and optional urgency card filter
  const filteredReminders = useMemo(() => {
    return vehicleReminders.filter((item) => {
      if (urgencyFilter === 'overdue') {
        return !item.is_completed && getReminderStatus(item).isOverdue;
      }
      if (urgencyFilter === 'dueSoon') {
        return !item.is_completed && getReminderStatus(item).isDueSoon;
      }
      if (urgencyFilter === 'done') {
        return Boolean(item.is_completed);
      }

      if (statusFilter === 'Pending') return !item.is_completed;
      if (statusFilter === 'Completed') return Boolean(item.is_completed);
      return true;
    });
  }, [vehicleReminders, statusFilter, urgencyFilter]);

  // Toggle an interactive urgency card filter
  const toggleUrgency = (key) => {
    setUrgencyFilter((prev) => (prev === key ? null : key));
  };

  // Confirm before permanently deleting a reminder
  const confirmDelete = (reminder) => {
    Alert.alert('Delete Reminder', `Remove "${reminder.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => removeReminder(reminder.id),
      },
    ]);
  };

  return (
    <View style={styles.container}>
      {/* Interactive urgency summary cards */}
      <View style={styles.summaryStrip}>
        <TouchableOpacity
          style={[
            styles.summaryCard,
            SHADOWS.card,
            urgencyFilter === 'overdue' && {
              borderColor: COLORS.danger,
              backgroundColor: COLORS.dangerLight,
            },
          ]}
          onPress={() => toggleUrgency('overdue')}
          activeOpacity={0.78}
        >
          <Text style={[styles.summaryNum, { color: COLORS.danger }]}>
            {counts.overdue}
          </Text>
          <Text style={styles.summaryLabel}>Overdue</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.summaryCard,
            SHADOWS.card,
            urgencyFilter === 'dueSoon' && {
              borderColor: COLORS.warning,
              backgroundColor: COLORS.warningLight,
            },
          ]}
          onPress={() => toggleUrgency('dueSoon')}
          activeOpacity={0.78}
        >
          <Text style={[styles.summaryNum, { color: COLORS.warning }]}>
            {counts.dueSoon}
          </Text>
          <Text style={styles.summaryLabel}>Due Soon</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.summaryCard,
            SHADOWS.card,
            urgencyFilter === 'done' && {
              borderColor: COLORS.success,
              backgroundColor: COLORS.successLight,
            },
          ]}
          onPress={() => toggleUrgency('done')}
          activeOpacity={0.78}
        >
          <Text style={[styles.summaryNum, { color: COLORS.success }]}>
            {counts.completed}
          </Text>
          <Text style={styles.summaryLabel}>Done</Text>
        </TouchableOpacity>
      </View>

      {/* Status filter segmented control */}
      <View style={[styles.segmentWrap, SHADOWS.card]}>
        {[
          { key: 'Pending', count: counts.pending },
          { key: 'Completed', count: counts.completed },
          { key: 'All', count: counts.total },
        ].map((tab) => {
          const active = !urgencyFilter && statusFilter === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              style={[styles.segmentBtn, active && styles.segmentBtnActive]}
              onPress={() => {
                setUrgencyFilter(null);
                setStatusFilter(tab.key);
              }}
            >
              <Text
                style={[styles.segmentText, active && styles.segmentTextActive]}
              >
                {tab.key} ({tab.count})
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <FlatList
        data={filteredReminders}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={COLORS.brandBlue}
          />
        }
        renderItem={({ item }) => (
          <ReminderItem
            reminder={item}
            onToggle={() => toggleReminder(item.id)}
            onSnooze={() => snoozeReminder(item.id, 7)}
            onPress={() =>
              router.push({
                pathname: '/add-edit',
                params: { type: 'reminder', id: String(item.id) },
              })
            }
            onDelete={() => confirmDelete(item)}
          />
        )}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <View style={styles.emptyIconWrap}>
              <MaterialCommunityIcons
                name="bell-check-outline"
                size={38}
                color={COLORS.brandBlue}
              />
            </View>
            <Text style={styles.emptyTitle}>No Matching Reminders</Text>
            <Text style={styles.emptySub}>
              Schedule oil changes, tire rotations, or insurance renewals using the + button in the dock.
            </Text>
            <TouchableOpacity
              style={styles.emptyBtn}
              onPress={() =>
                router.push({
                  pathname: '/add-edit',
                  params: {
                    type: 'reminder',
                    vehicleId: selectedVehicleId ? String(selectedVehicleId) : '',
                  },
                })
              }
            >
              <Text style={styles.emptyBtnText}>Create Reminder</Text>
            </TouchableOpacity>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  summaryStrip: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 14,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: 14,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  summaryNum: {
    fontSize: 20,
    fontWeight: '800',
  },
  summaryLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textMuted,
    marginTop: 2,
    textTransform: 'uppercase',
  },
  segmentWrap: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 4,
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: 'center',
  },
  segmentBtnActive: {
    backgroundColor: COLORS.brandBlue,
  },
  segmentText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  segmentTextActive: {
    color: COLORS.white,
    fontWeight: '700',
  },
  listContent: {
    padding: 16,
    paddingBottom: 110,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 42,
    paddingHorizontal: 24,
  },
  emptyIconWrap: {
    width: 68,
    height: 68,
    borderRadius: 22,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 14,
  },
  emptySub: {
    fontSize: 13,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 19,
  },
  emptyBtn: {
    marginTop: 14,
    backgroundColor: COLORS.brandBlue,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  emptyBtnText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '700',
  },
});
