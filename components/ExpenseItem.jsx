import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, SHADOWS } from '../constants/theme';
import {
  formatCurrency,
  formatDate,
  formatOdometer,
  getCategoryMeta,
} from '../utils/helpers';

// Elevated row card representing a single vehicle expense entry
export default function ExpenseItem({ expense, onPress, onDelete }) {
  const categoryMeta = getCategoryMeta(expense.category);

  return (
    <TouchableOpacity
      style={[styles.card, SHADOWS.card]}
      onPress={onPress}
      activeOpacity={0.78}
    >
      <View
        style={[
          styles.iconBox,
          { backgroundColor: `${categoryMeta.color}18` },
        ]}
      >
        <MaterialCommunityIcons
          name={categoryMeta.icon}
          size={22}
          color={categoryMeta.color}
        />
      </View>

      <View style={styles.content}>
        <View style={styles.topRow}>
          <Text style={styles.title} numberOfLines={1}>
            {expense.title}
          </Text>
          <Text style={styles.amount}>{formatCurrency(expense.amount)}</Text>
        </View>

        <View style={styles.metaRow}>
          <View
            style={[
              styles.categoryPill,
              { backgroundColor: `${categoryMeta.color}14` },
            ]}
          >
            <Text style={[styles.categoryText, { color: categoryMeta.color }]}>
              {expense.category}
            </Text>
          </View>
          <Text style={styles.vehicleText} numberOfLines={1}>
            {expense.vehicle_name || 'Vehicle'}
          </Text>
        </View>

        {expense.notes ? (
          <Text style={styles.notesText} numberOfLines={1}>
            {expense.notes}
          </Text>
        ) : null}

        <View style={styles.bottomRow}>
          <View style={styles.dateWrap}>
            <Text style={styles.dateText}>
              {formatDate(expense.date)}
              {expense.odometer ? ` • ${formatOdometer(expense.odometer)}` : ''}
            </Text>
            <View
              style={[
                styles.syncDot,
                {
                  backgroundColor: expense.synced
                    ? COLORS.success
                    : COLORS.warning,
                },
              ]}
            />
          </View>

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
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  iconBox: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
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
  amount: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.brandCyan,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 5,
  },
  categoryPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  categoryText: {
    fontSize: 11,
    fontWeight: '700',
  },
  vehicleText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  notesText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 5,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  dateWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dateText: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  syncDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  deleteBtn: {
    padding: 4,
    borderRadius: 8,
    backgroundColor: COLORS.dangerLight,
  },
});
