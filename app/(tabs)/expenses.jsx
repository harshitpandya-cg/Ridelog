import React, { useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import useStore from '../../store/useStore';
import ExpenseItem from '../../components/ExpenseItem';
import { COLORS, EXPENSE_CATEGORIES, SHADOWS } from '../../constants/theme';
import { formatCurrency } from '../../utils/helpers';

const SORT_MODES = [
  { key: 'newest', label: 'Newest' },
  { key: 'highest', label: 'Highest ₹' },
  { key: 'lowest', label: 'Lowest ₹' },
];

// Interactive Expenses screen with search, sort toggle, category/vehicle filters, and pull-to-refresh
export default function ExpensesScreen() {
  const router = useRouter();
  const loadAll = useStore((state) => state.loadAll);
  const vehicles = useStore((state) => state.vehicles);
  const expenses = useStore((state) => state.expenses);
  const selectedVehicleId = useStore((state) => state.selectedVehicleId);
  const setSelectedVehicleId = useStore((state) => state.setSelectedVehicleId);
  const selectedCategory = useStore((state) => state.selectedCategory);
  const setSelectedCategory = useStore((state) => state.setSelectedCategory);
  const removeExpense = useStore((state) => state.removeExpense);
  const syncStatus = useStore((state) => state.syncStatus);
  const syncPending = useStore((state) => state.syncPending);

  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState('newest');
  const [refreshing, setRefreshing] = useState(false);

  // Pull-to-refresh handler reloading expenses and syncing with backend
  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await loadAll();
    } finally {
      setRefreshing(false);
    }
  };

  // Cycle between Newest, Highest ₹, and Lowest ₹ sorting
  const cycleSortMode = () => {
    const idx = SORT_MODES.findIndex((m) => m.key === sortMode);
    const next = SORT_MODES[(idx + 1) % SORT_MODES.length];
    setSortMode(next.key);
  };

  // Filter and sort expenses by vehicle, category, search query, and sort mode
  const filteredExpenses = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = expenses.filter((item) => {
      const matchesVehicle =
        selectedVehicleId === null || item.vehicle_id === selectedVehicleId;
      const matchesCategory =
        selectedCategory === 'All' || item.category === selectedCategory;
      const matchesQuery =
        !query ||
        (item.title || '').toLowerCase().includes(query) ||
        (item.vehicle_name || '').toLowerCase().includes(query) ||
        (item.category || '').toLowerCase().includes(query) ||
        (item.notes || '').toLowerCase().includes(query);
      return matchesVehicle && matchesCategory && matchesQuery;
    });

    if (sortMode === 'highest') {
      return [...list].sort((a, b) => (Number(b.amount) || 0) - (Number(a.amount) || 0));
    }
    if (sortMode === 'lowest') {
      return [...list].sort((a, b) => (Number(a.amount) || 0) - (Number(b.amount) || 0));
    }
    return list;
  }, [expenses, selectedVehicleId, selectedCategory, searchQuery, sortMode]);

  const totalAmount = useMemo(
    () =>
      filteredExpenses.reduce(
        (sum, item) => sum + (Number(item.amount) || 0),
        0
      ),
    [filteredExpenses]
  );

  const avgAmount =
    filteredExpenses.length > 0 ? totalAmount / filteredExpenses.length : 0;

  const currentSortLabel =
    SORT_MODES.find((m) => m.key === sortMode)?.label || 'Newest';

  // Prompt the user before deleting an expense entry
  const confirmDelete = (expense) => {
    Alert.alert(
      'Delete Expense',
      `Remove "${expense.title}" (${formatCurrency(expense.amount)})?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => removeExpense(expense.id),
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      {/* Search, sort, filter chips, and summary header */}
      <View style={styles.filtersWrap}>
        <View style={styles.searchRow}>
          <View style={[styles.searchBox, SHADOWS.card]}>
            <MaterialCommunityIcons
              name="magnify"
              size={20}
              color={COLORS.textMuted}
            />
            <TextInput
              style={styles.searchInput}
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search expenses or notes..."
              placeholderTextColor={COLORS.textMuted}
            />
            {searchQuery ? (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <MaterialCommunityIcons
                  name="close-circle"
                  size={18}
                  color={COLORS.textMuted}
                />
              </TouchableOpacity>
            ) : null}
          </View>

          <TouchableOpacity
            style={[styles.sortBtn, SHADOWS.card]}
            onPress={cycleSortMode}
            activeOpacity={0.78}
          >
            <MaterialCommunityIcons
              name="sort-variant"
              size={16}
              color={COLORS.brandBlue}
            />
            <Text style={styles.sortText}>{currentSortLabel}</Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
        >
          <TouchableOpacity
            style={[styles.chip, selectedVehicleId === null && styles.chipActive]}
            onPress={() => setSelectedVehicleId(null)}
          >
            <Text
              style={[
                styles.chipText,
                selectedVehicleId === null && styles.chipTextActive,
              ]}
            >
              All Vehicles
            </Text>
          </TouchableOpacity>
          {vehicles.map((vehicle) => {
            const active = selectedVehicleId === vehicle.id;
            return (
              <TouchableOpacity
                key={vehicle.id}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => setSelectedVehicleId(vehicle.id)}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {vehicle.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
        >
          <TouchableOpacity
            style={[
              styles.catChip,
              selectedCategory === 'All' && styles.catChipActive,
            ]}
            onPress={() => setSelectedCategory('All')}
          >
            <Text
              style={[
                styles.catChipText,
                selectedCategory === 'All' && styles.catChipTextActive,
              ]}
            >
              All
            </Text>
          </TouchableOpacity>

          {EXPENSE_CATEGORIES.map((category) => {
            const active = selectedCategory === category.name;
            return (
              <TouchableOpacity
                key={category.name}
                style={[styles.catChip, active && styles.catChipActive]}
                onPress={() => setSelectedCategory(category.name)}
              >
                <MaterialCommunityIcons
                  name={category.icon}
                  size={13}
                  color={active ? COLORS.brandBlue : category.color}
                />
                <Text
                  style={[styles.catChipText, active && styles.catChipTextActive]}
                >
                  {category.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Filtered total and backend sync summary bar */}
        <View style={[styles.summaryBar, SHADOWS.card]}>
          <View>
            <Text style={styles.summaryLabel}>
              {filteredExpenses.length}{' '}
              {filteredExpenses.length === 1 ? 'entry' : 'entries'} • Avg{' '}
              {formatCurrency(avgAmount)}
            </Text>
            <Text style={styles.summaryTotal}>{formatCurrency(totalAmount)}</Text>
          </View>

          <TouchableOpacity
            style={styles.syncBadge}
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
              size={15}
              color={
                syncStatus === 'synced'
                  ? COLORS.success
                  : syncStatus === 'syncing'
                  ? COLORS.brandBlue
                  : COLORS.textMuted
              }
            />
            <Text style={styles.syncText}>
              {syncStatus === 'synced'
                ? 'Synced'
                : syncStatus === 'syncing'
                ? 'Syncing...'
                : 'Sync'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={filteredExpenses}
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
          <ExpenseItem
            expense={item}
            onPress={() =>
              router.push({
                pathname: '/add-edit',
                params: { type: 'expense', id: String(item.id) },
              })
            }
            onDelete={() => confirmDelete(item)}
          />
        )}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <View style={styles.emptyIconWrap}>
              <MaterialCommunityIcons
                name="receipt-text-outline"
                size={38}
                color={COLORS.brandBlue}
              />
            </View>
            <Text style={styles.emptyTitle}>No Expenses Found</Text>
            <Text style={styles.emptySub}>
              Tap + in the bottom bar or the button below to log fuel, service, or repairs.
            </Text>
            <TouchableOpacity
              style={styles.emptyBtn}
              onPress={() =>
                router.push({
                  pathname: '/add-edit',
                  params: {
                    type: 'expense',
                    vehicleId: selectedVehicleId ? String(selectedVehicleId) : '',
                  },
                })
              }
            >
              <Text style={styles.emptyBtnText}>Log First Expense</Text>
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
  filtersWrap: {
    paddingTop: 12,
    paddingHorizontal: 16,
    gap: 9,
  },
  searchRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.card,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.text,
    paddingVertical: 2,
  },
  sortBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.card,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sortText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.brandBlue,
  },
  chipRow: {
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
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
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  catChipActive: {
    backgroundColor: COLORS.primaryLight,
    borderColor: COLORS.brandBlue,
  },
  catChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  catChipTextActive: {
    color: COLORS.brandBlue,
    fontWeight: '700',
  },
  summaryBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  summaryLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  summaryTotal: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.brandCyan,
    marginTop: 2,
  },
  syncBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  syncText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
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
