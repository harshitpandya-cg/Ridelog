import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, SHADOWS } from '../constants/theme';
import {
  formatDate,
  formatOdometer,
  getReminderStatus,
} from '../utils/helpers';

// Elevated interactive reminder card with completion toggle, 1-tap +7d snooze, and delete
export default function ReminderItem({
  reminder,
  onToggle,
  onSnooze,
  onPress,
  onDelete,
}) {
  const status = getReminderStatus(reminder);
  const isCompleted = Boolean(reminder.is_completed);

  return (
    <TouchableOpacity
      style={[
        styles.card,
        SHADOWS.card,
        { borderLeftColor: status.color },
        isCompleted && styles.cardCompleted,
      ]}
      onPress={isCompleted ? undefined : onPress}
      activeOpacity={isCompleted ? 1 : 0.78}
    >
      <TouchableOpacity
        style={styles.checkboxBtn}
        onPress={isCompleted ? undefined : onToggle}
        disabled={isCompleted}
        activeOpacity={isCompleted ? 1 : 0.7}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <MaterialCommunityIcons
          name={isCompleted ? 'checkbox-marked-circle' : 'checkbox-blank-circle-outline'}
          size={26}
          color={isCompleted ? COLORS.success : status.color}
        />
      </TouchableOpacity>

      <View style={styles.content}>
        <View style={styles.topRow}>
          <Text
            style={[styles.title, isCompleted && styles.titleCompleted]}
            numberOfLines={1}
          >
            {reminder.title}
          </Text>
          <View
            style={[
              styles.badge,
              { backgroundColor: status.backgroundColor },
            ]}
          >
            <Text style={[styles.badgeText, { color: status.color }]}>
              {status.label}
            </Text>
          </View>
        </View>

        <View style={styles.metaRow}>
          <Text style={styles.vehicleText} numberOfLines={1}>
            {reminder.vehicle_name || 'Vehicle'}
          </Text>
          {reminder.repeat_interval && reminder.repeat_interval !== 'None' ? (
            <View style={styles.repeatChip}>
              <MaterialCommunityIcons
                name="repeat"
                size={11}
                color={COLORS.brandCyan}
              />
              <Text style={styles.repeatText}>{reminder.repeat_interval}</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.bottomRow}>
          <View style={styles.dueWrap}>
            <MaterialCommunityIcons
              name="calendar-clock"
              size={13}
              color={COLORS.textMuted}
            />
            <Text style={styles.dueText}>
              Due {formatDate(reminder.due_date)}
              {reminder.due_odometer ? ` • ${formatOdometer(reminder.due_odometer)}` : ''}
            </Text>
          </View>

          <View style={styles.actionsWrap}>
            {!isCompleted && onSnooze ? (
              <TouchableOpacity
                onPress={onSnooze}
                style={styles.snoozeBtn}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              >
                <MaterialCommunityIcons
                  name="calendar-plus"
                  size={13}
                  color={COLORS.brandBlue}
                />
                <Text style={styles.snoozeText}>+7d</Text>
              </TouchableOpacity>
            ) : null}

            {onDelete ? (
              <TouchableOpacity
                onPress={onDelete}
                style={styles.deleteBtn}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <MaterialCommunityIcons
                  name="trash-can-outline"
                  size={17}
                  color={COLORS.danger}
                />
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderLeftWidth: 4,
  },
  cardCompleted: {
    opacity: 0.72,
  },
  checkboxBtn: {
    marginRight: 12,
  },
  content: {
    flex: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
  },
  titleCompleted: {
    textDecorationLine: 'line-through',
    color: COLORS.textMuted,
  },
  badge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  vehicleText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  repeatChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  repeatText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.brandCyan,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  dueWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flex: 1,
  },
  dueText: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  actionsWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  snoozeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: COLORS.primaryLight,
  },
  snoozeText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.brandBlue,
  },
  deleteBtn: {
    padding: 4,
    borderRadius: 8,
    backgroundColor: COLORS.dangerLight,
  },
});
