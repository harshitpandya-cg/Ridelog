import React, { useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import useStore from '../../store/useStore';
import useVehicleStats from '../../hooks/useVehicleStats';
import StatCard from '../../components/StatCard';
import ExpenseItem from '../../components/ExpenseItem';
import ReminderItem from '../../components/ReminderItem';
import { COLORS, SHADOWS } from '../../constants/theme';
import { formatCurrency, formatOdometer } from '../../utils/helpers';

// Interactive Rydex Dashboard with pull-to-refresh, tappable chart bars, and category drill-down
export default function DashboardScreen() {
  const router = useRouter();
  const loadAll = useStore((state) => state.loadAll);
  const selectedVehicleId = useStore((state) => state.selectedVehicleId);
  const setSelectedVehicleId = useStore((state) => state.setSelectedVehicleId);
  const setSelectedCategory = useStore((state) => state.setSelectedCategory);
  const toggleReminder = useStore((state) => state.toggleReminder);
  const snoozeReminder = useStore((state) => state.snoozeReminder);
  const syncPending = useStore((state) => state.syncPending);

  const [refreshing, setRefreshing] = useState(false);
  const [heroMode, setHeroMode] = useState('total');
  const [selectedMonthKey, setSelectedMonthKey] = useState(null);

  const {
    vehicles,
    selectedVehicle,
    filteredExpenses,
    stats,
    monthlyData,
    sixMonthTotal,
    categoryData,
    upcomingReminders,
    recentExpenses,
    syncStatus,
  } = useVehicleStats();

  // Pull-to-refresh handler reloading local data and triggering backend sync
  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await loadAll();
    } finally {
      setRefreshing(false);
    }
  };

  // Navigate to the Add/Edit form for creating a vehicle, expense, or reminder
  const openAddForm = (type) => {
    router.push({
      pathname: '/add-edit',
      params: {
        type,
        vehicleId: selectedVehicleId ? String(selectedVehicleId) : '',
      },
    });
  };

  // Drill down into Expenses filtered by a tapped category
  const openCategoryExpenses = (categoryName) => {
    setSelectedCategory(categoryName);
    router.push('/(tabs)/expenses');
  };

  const peakMonthTotal = Math.max(...monthlyData.map((b) => b.total), 0);
  const inspectedMonth =
    monthlyData.find((b) => b.key === selectedMonthKey) || null;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
          tintColor={COLORS.brandBlue}
        />
      }
    >
      {/* Interactive Hero overview card */}
      <TouchableOpacity
        style={[styles.heroCard, SHADOWS.elevated]}
        onPress={() =>
          setHeroMode((prev) => (prev === 'total' ? 'month' : 'total'))
        }
        activeOpacity={0.92}
      >
        <View style={styles.heroTopRow}>
          <View style={styles.heroScopeWrap}>
            <MaterialCommunityIcons
              name={selectedVehicle ? 'car' : 'garage'}
              size={16}
              color="#38BDF8"
            />
            <Text style={styles.heroScopeText} numberOfLines={1}>
              {selectedVehicle ? selectedVehicle.name : 'All Garage Vehicles'}
            </Text>
          </View>

          <TouchableOpacity
            style={styles.syncPill}
            onPress={() => syncPending()}
            activeOpacity={0.75}
          >
            <MaterialCommunityIcons
              name={
                syncStatus === 'synced'
                  ? 'cloud-check'
                  : syncStatus === 'syncing'
                  ? 'cloud-sync'
                  : 'cloud-off-outline'
              }
              size={13}
              color={syncStatus === 'synced' ? '#34D399' : '#38BDF8'}
            />
            <Text style={styles.syncPillText}>
              {syncStatus === 'synced'
                ? 'Synced'
                : syncStatus === 'syncing'
                ? 'Syncing'
                : 'Sync'}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.heroMetricHeader}>
          <Text style={styles.heroLabel}>
            {heroMode === 'total'
              ? 'Total Maintenance & Fuel Spend'
              : 'This Month Spend'}
          </Text>
          <View style={styles.swapHint}>
            <MaterialCommunityIcons name="swap-vertical" size={12} color="#94A3B8" />
            <Text style={styles.swapHintText}>Tap to switch</Text>
          </View>
        </View>

        <Text style={styles.heroAmount}>
          {formatCurrency(heroMode === 'total' ? stats.totalSpent : stats.monthSpent)}
        </Text>

        <View style={styles.heroMetaRow}>
          <View style={styles.heroMetaChip}>
            <MaterialCommunityIcons
              name="calendar-month"
              size={14}
              color="#38BDF8"
            />
            <Text style={styles.heroMetaText}>
              {heroMode === 'total'
                ? `This month: ${formatCurrency(stats.monthSpent)}`
                : `All time: ${formatCurrency(stats.totalSpent)}`}
            </Text>
          </View>

          {selectedVehicle ? (
            <View style={styles.heroMetaChip}>
              <MaterialCommunityIcons
                name="speedometer"
                size={14}
                color="#2DD4BF"
              />
              <Text style={styles.heroMetaText}>
                {formatOdometer(selectedVehicle.odometer)}
              </Text>
            </View>
          ) : null}
        </View>

        {/* Quick action pills */}
        <View style={styles.heroActions}>
          <TouchableOpacity
            style={styles.heroActionPrimary}
            onPress={() => openAddForm('expense')}
            activeOpacity={0.85}
          >
            <MaterialCommunityIcons
              name="plus-circle"
              size={17}
              color={COLORS.white}
            />
            <Text style={styles.heroActionPrimaryText}>Expense</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.heroActionSecondary}
            onPress={() => openAddForm('reminder')}
            activeOpacity={0.85}
          >
            <MaterialCommunityIcons
              name="bell-plus"
              size={17}
              color="#38BDF8"
            />
            <Text style={styles.heroActionSecondaryText}>Reminder</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.heroActionSecondary}
            onPress={() => openAddForm('vehicle')}
            activeOpacity={0.85}
          >
            <MaterialCommunityIcons name="car" size={17} color="#2DD4BF" />
            <Text style={styles.heroActionSecondaryText}>Vehicle</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>

      {/* Vehicle filter bar */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow}
      >
        <TouchableOpacity
          style={[
            styles.chip,
            SHADOWS.card,
            selectedVehicleId === null && styles.chipActive,
          ]}
          onPress={() => setSelectedVehicleId(null)}
        >
          <MaterialCommunityIcons
            name="garage"
            size={15}
            color={selectedVehicleId === null ? COLORS.white : COLORS.textMuted}
          />
          <Text
            style={[
              styles.chipText,
              selectedVehicleId === null && styles.chipTextActive,
            ]}
          >
            All ({vehicles.length})
          </Text>
        </TouchableOpacity>

        {vehicles.map((vehicle) => {
          const isActive = selectedVehicleId === vehicle.id;
          return (
            <TouchableOpacity
              key={vehicle.id}
              style={[styles.chip, SHADOWS.card, isActive && styles.chipActive]}
              onPress={() => setSelectedVehicleId(vehicle.id)}
            >
              <MaterialCommunityIcons
                name="car"
                size={15}
                color={isActive ? COLORS.white : COLORS.brandBlue}
              />
              <Text
                style={[styles.chipText, isActive && styles.chipTextActive]}
              >
                {vehicle.name}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Empty onboarding banner when no vehicles are registered yet */}
      {vehicles.length === 0 ? (
        <View style={[styles.welcomeCard, SHADOWS.card]}>
          <View style={styles.welcomeIconWrap}>
            <MaterialCommunityIcons
              name="car-wrench"
              size={34}
              color={COLORS.brandBlue}
            />
          </View>
          <Text style={styles.welcomeTitle}>Start Your Rydex Garage</Text>
          <Text style={styles.welcomeText}>
            Register your first vehicle to log expenses, inspect interactive charts, and get maintenance alerts.
          </Text>
          <TouchableOpacity
            style={styles.welcomeBtn}
            onPress={() => openAddForm('vehicle')}
          >
            <Text style={styles.welcomeBtnText}>Add Your First Vehicle</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {/* KPI summary grid */}
      <View style={styles.statsGrid}>
        <View style={styles.statsRow}>
          <StatCard
            title="Entries"
            value={String(filteredExpenses.length)}
            subtitle={`Avg ${formatCurrency(stats.avgExpense)}`}
            icon="receipt-text-outline"
            color={COLORS.brandCyan}
            onPress={() => {
              setSelectedCategory('All');
              router.push('/(tabs)/expenses');
            }}
          />
          <StatCard
            title="This Month"
            value={formatCurrency(stats.monthSpent)}
            subtitle="Current month"
            icon="trending-up"
            color={COLORS.brandMint}
            onPress={() => router.push('/(tabs)/expenses')}
          />
        </View>

        <View style={styles.statsRow}>
          <StatCard
            title="Garage"
            value={String(vehicles.length)}
            subtitle={vehicles.length === 1 ? 'Active vehicle' : 'Active vehicles'}
            icon="car-multiple"
            color={COLORS.brandBlue}
            onPress={() => router.push('/(tabs)/vehicles')}
          />
          <StatCard
            title="Reminders"
            value={String(stats.pendingCount)}
            subtitle={
              stats.overdueCount > 0
                ? `${stats.overdueCount} overdue`
                : `${stats.dueSoonCount} due soon`
            }
            icon="bell-ring-outline"
            color={stats.overdueCount > 0 ? COLORS.danger : COLORS.warning}
            onPress={() => router.push('/(tabs)/reminders')}
          />
        </View>
      </View>

      {/* Interactive 6-Month Spending Bar Chart */}
      <View style={[styles.sectionCard, SHADOWS.card]}>
        <View style={styles.sectionHeaderRow}>
          <View>
            <Text style={styles.sectionTitle}>Monthly Spending</Text>
            <Text style={styles.sectionHint}>Tap any bar to inspect month details</Text>
          </View>
          <View style={styles.sectionBadge}>
            <Text style={styles.sectionBadgeText}>
              6M: {formatCurrency(sixMonthTotal)}
            </Text>
          </View>
        </View>

        <View style={styles.barChart}>
          {monthlyData.map((bucket) => {
            const barHeight = Math.max(
              Math.round(bucket.ratio * 112),
              bucket.total > 0 ? 10 : 4
            );
            const isPeak = bucket.total > 0 && bucket.total === peakMonthTotal;
            const isSelected = bucket.key === selectedMonthKey;

            return (
              <TouchableOpacity
                key={bucket.key}
                style={styles.barCol}
                onPress={() =>
                  setSelectedMonthKey((prev) =>
                    prev === bucket.key ? null : bucket.key
                  )
                }
                activeOpacity={0.75}
              >
                <Text
                  style={[
                    styles.barValue,
                    isPeak && styles.barValuePeak,
                    isSelected && styles.barValueSelected,
                  ]}
                  numberOfLines={1}
                >
                  {bucket.total > 0
                    ? `₹${Math.round(bucket.total).toLocaleString('en-IN')}`
                    : ''}
                </Text>
                <View style={styles.barTrack}>
                  <View
                    style={[
                      styles.barFill,
                      isSelected && styles.barFillSelected,
                      {
                        height: barHeight,
                        backgroundColor: isSelected
                          ? COLORS.brandCyan
                          : bucket.total === 0
                          ? COLORS.surfaceMuted
                          : isPeak
                          ? COLORS.brandMint
                          : COLORS.brandBlue,
                      },
                    ]}
                  />
                </View>
                <Text
                  style={[
                    styles.barLabel,
                    isPeak && styles.barLabelPeak,
                    isSelected && styles.barLabelSelected,
                  ]}
                >
                  {bucket.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {inspectedMonth ? (
          <View style={styles.monthDetailBox}>
            <View style={styles.monthDetailTextWrap}>
              <Text style={styles.monthDetailTitle}>
                {inspectedMonth.label} ({inspectedMonth.key})
              </Text>
              <Text style={styles.monthDetailSub}>
                {formatCurrency(inspectedMonth.total)} • {inspectedMonth.count}{' '}
                {inspectedMonth.count === 1 ? 'entry' : 'entries'}
                {inspectedMonth.topCategory
                  ? ` • Top: ${inspectedMonth.topCategory}`
                  : ''}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => {
                setSelectedCategory('All');
                router.push('/(tabs)/expenses');
              }}
              style={styles.monthDetailBtn}
            >
              <Text style={styles.monthDetailBtnText}>View</Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </View>

      {/* Interactive Spending Breakdown by Category */}
      <View style={[styles.sectionCard, SHADOWS.card]}>
        <View style={styles.sectionHeaderRow}>
          <View>
            <Text style={styles.sectionTitle}>Spending by Category</Text>
            <Text style={styles.sectionHint}>Tap a category to filter expenses</Text>
          </View>
        </View>

        {categoryData.length === 0 ? (
          <Text style={styles.emptyHint}>
            Log an expense to see category breakdown charts.
          </Text>
        ) : (
          <>
            <View style={styles.stackedBar}>
              {categoryData.map((item) => (
                <View
                  key={item.category}
                  style={{
                    flex: Math.max(item.total, 0.01),
                    backgroundColor: item.color,
                    height: '100%',
                  }}
                />
              ))}
            </View>

            {categoryData.map((item) => (
              <TouchableOpacity
                key={item.category}
                style={styles.catRow}
                onPress={() => openCategoryExpenses(item.category)}
                activeOpacity={0.75}
              >
                <View style={styles.catHeader}>
                  <View style={styles.catLabelWrap}>
                    <View
                      style={[
                        styles.catIconDot,
                        { backgroundColor: `${item.color}1E` },
                      ]}
                    >
                      <MaterialCommunityIcons
                        name={item.icon}
                        size={14}
                        color={item.color}
                      />
                    </View>
                    <Text style={styles.catName}>{item.category}</Text>
                  </View>
                  <View style={styles.catRightWrap}>
                    <Text style={styles.catAmount}>
                      {formatCurrency(item.total)} ({item.percentage}%)
                    </Text>
                    <MaterialCommunityIcons
                      name="arrow-right"
                      size={14}
                      color={COLORS.textMuted}
                    />
                  </View>
                </View>
                <View style={styles.progressTrack}>
                  <View
                    style={[
                      styles.progressFill,
                      {
                        width: `${Math.max(item.percentage, 4)}%`,
                        backgroundColor: item.color,
                      },
                    ]}
                  />
                </View>
              </TouchableOpacity>
            ))}
          </>
        )}
      </View>

      {/* Upcoming maintenance reminders */}
      <View style={styles.listSection}>
        <View style={styles.listHeader}>
          <Text style={styles.listSectionTitle}>Upcoming Reminders</Text>
          <TouchableOpacity onPress={() => router.push('/(tabs)/reminders')}>
            <Text style={styles.seeAll}>See All</Text>
          </TouchableOpacity>
        </View>

        {upcomingReminders.length === 0 ? (
          <View style={[styles.emptyBox, SHADOWS.card]}>
            <Text style={styles.emptyHint}>No pending maintenance reminders.</Text>
          </View>
        ) : (
          upcomingReminders.map((reminder) => (
            <ReminderItem
              key={reminder.id}
              reminder={reminder}
              onToggle={() => toggleReminder(reminder.id)}
              onSnooze={() => snoozeReminder(reminder.id, 7)}
              onPress={() =>
                router.push({
                  pathname: '/add-edit',
                  params: { type: 'reminder', id: String(reminder.id) },
                })
              }
            />
          ))
        )}
      </View>

      {/* Recent expenses */}
      <View style={styles.listSection}>
        <View style={styles.listHeader}>
          <Text style={styles.listSectionTitle}>Recent Expenses</Text>
          <TouchableOpacity onPress={() => router.push('/(tabs)/expenses')}>
            <Text style={styles.seeAll}>See All</Text>
          </TouchableOpacity>
        </View>

        {recentExpenses.length === 0 ? (
          <View style={[styles.emptyBox, SHADOWS.card]}>
            <Text style={styles.emptyHint}>No expenses logged yet.</Text>
          </View>
        ) : (
          recentExpenses.map((expense) => (
            <ExpenseItem
              key={expense.id}
              expense={expense}
              onPress={() =>
                router.push({
                  pathname: '/add-edit',
                  params: { type: 'expense', id: String(expense.id) },
                })
              }
            />
          ))
        )}
      </View>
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
    paddingBottom: 110,
  },
  heroCard: {
    backgroundColor: COLORS.primaryMid,
    borderRadius: 22,
    padding: 18,
    marginBottom: 14,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroScopeWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    marginRight: 10,
  },
  heroScopeText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#E0F2FE',
  },
  syncPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  syncPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.white,
  },
  heroMetricHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  heroLabel: {
    fontSize: 12,
    color: '#94A3B8',
  },
  swapHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  swapHintText: {
    fontSize: 11,
    color: '#94A3B8',
  },
  heroAmount: {
    fontSize: 34,
    fontWeight: '800',
    color: COLORS.white,
    letterSpacing: -0.6,
    marginTop: 2,
  },
  heroMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  heroMetaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.09)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  heroMetaText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#E2E8F0',
  },
  heroActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 16,
  },
  heroActionPrimary: {
    flex: 1.15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.brandBlue,
    paddingVertical: 10,
    borderRadius: 12,
  },
  heroActionPrimaryText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.white,
  },
  heroActionSecondary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.11)',
    paddingVertical: 10,
    borderRadius: 12,
  },
  heroActionSecondaryText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.white,
  },
  chipRow: {
    gap: 8,
    paddingBottom: 14,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: {
    backgroundColor: COLORS.brandBlue,
    borderColor: COLORS.brandBlue,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
  },
  chipTextActive: {
    color: COLORS.white,
    fontWeight: '700',
  },
  welcomeCard: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 20,
    alignItems: 'center',
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  welcomeIconWrap: {
    width: 62,
    height: 62,
    borderRadius: 20,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  welcomeTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 12,
    textAlign: 'center',
  },
  welcomeText: {
    fontSize: 13,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 19,
  },
  welcomeBtn: {
    marginTop: 14,
    backgroundColor: COLORS.brandBlue,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 12,
  },
  welcomeBtnText: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 14,
  },
  statsGrid: {
    gap: 10,
    marginBottom: 14,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  sectionCard: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
  },
  sectionHint: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  sectionBadge: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  sectionBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.brandBlue,
  },
  barChart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 158,
    paddingTop: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingBottom: 6,
  },
  barCol: {
    flex: 1,
    alignItems: 'center',
  },
  barValue: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textMuted,
    marginBottom: 4,
    height: 14,
  },
  barValuePeak: {
    color: COLORS.brandMint,
  },
  barValueSelected: {
    color: COLORS.brandCyan,
  },
  barTrack: {
    height: 112,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  barFill: {
    width: 24,
    borderRadius: 8,
  },
  barFillSelected: {
    width: 28,
  },
  barLabel: {
    marginTop: 6,
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  barLabelPeak: {
    color: COLORS.brandMint,
    fontWeight: '800',
  },
  barLabelSelected: {
    color: COLORS.brandCyan,
    fontWeight: '800',
  },
  monthDetailBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.primaryLight,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 12,
  },
  monthDetailTextWrap: {
    flex: 1,
    marginRight: 8,
  },
  monthDetailTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.text,
  },
  monthDetailSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  monthDetailBtn: {
    backgroundColor: COLORS.brandBlue,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  monthDetailBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.white,
  },
  stackedBar: {
    flexDirection: 'row',
    height: 10,
    borderRadius: 999,
    overflow: 'hidden',
    backgroundColor: COLORS.surfaceElevated,
    marginTop: 4,
    marginBottom: 14,
    gap: 2,
  },
  catRow: {
    marginBottom: 12,
  },
  catHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  catLabelWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  catIconDot: {
    width: 24,
    height: 24,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catName: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
  catRightWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  catAmount: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  progressTrack: {
    height: 7,
    borderRadius: 999,
    backgroundColor: COLORS.surfaceElevated,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  listSection: {
    marginBottom: 12,
  },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  listSectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
  },
  seeAll: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.brandBlue,
  },
  emptyBox: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  emptyHint: {
    fontSize: 13,
    color: COLORS.textMuted,
  },
});
