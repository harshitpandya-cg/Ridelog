import React, { useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import useStore from '../../store/useStore';
import { COLORS, SHADOWS } from '../../constants/theme';
import { formatCurrency, formatOdometer } from '../../utils/helpers';

// Interactive Garage screen with quick odometer modal, pull-to-refresh, and vehicle cards
export default function VehiclesScreen() {
  const router = useRouter();
  const loadAll = useStore((state) => state.loadAll);
  const vehicles = useStore((state) => state.vehicles);
  const expenses = useStore((state) => state.expenses);
  const reminders = useStore((state) => state.reminders);
  const removeVehicle = useStore((state) => state.removeVehicle);
  const updateVehicleOdometer = useStore((state) => state.updateVehicleOdometer);
  const setSelectedVehicleId = useStore((state) => state.setSelectedVehicleId);

  const [refreshing, setRefreshing] = useState(false);
  const [odometerModalVehicle, setOdometerModalVehicle] = useState(null);
  const [odometerDraft, setOdometerDraft] = useState('');

  // Pull-to-refresh handler reloading garage data
  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await loadAll();
    } finally {
      setRefreshing(false);
    }
  };

  // Open quick odometer update modal for a vehicle
  const openOdometerModal = (vehicle) => {
    setOdometerModalVehicle(vehicle);
    setOdometerDraft(String(vehicle.odometer || 0));
  };

  // Save the updated odometer reading from the modal
  const handleSaveOdometer = async () => {
    if (!odometerModalVehicle) return;
    const numeric = Number(odometerDraft);
    if (!Number.isFinite(numeric) || numeric < 0) {
      Alert.alert('Invalid Reading', 'Enter a valid non-negative odometer value.');
      return;
    }
    await updateVehicleOdometer(odometerModalVehicle.id, numeric);
    setOdometerModalVehicle(null);
  };

  // Confirm before deleting a vehicle and its associated expenses and reminders
  const confirmDelete = (vehicle) => {
    Alert.alert(
      'Delete Vehicle',
      `Deleting "${vehicle.name}" will also remove all its expenses and reminders. Continue?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => removeVehicle(vehicle.id),
        },
      ]
    );
  };

  // Pick a matching icon for the vehicle fuel type
  const getVehicleIcon = (fuelType) => {
    if (fuelType === 'Electric') return 'car-electric';
    if (fuelType === 'Hybrid') return 'car-connected';
    return 'car';
  };

  // Render an individual elevated vehicle card
  const renderVehicleCard = ({ item }) => {
    const vehicleExpenses = expenses.filter((e) => e.vehicle_id === item.id);
    const totalSpent = vehicleExpenses.reduce(
      (sum, e) => sum + (Number(e.amount) || 0),
      0
    );
    const pendingReminders = reminders.filter(
      (r) => r.vehicle_id === item.id && !r.is_completed
    ).length;

    const subtitleParts = [item.year, item.make, item.model].filter(Boolean);

    return (
      <TouchableOpacity
        style={[styles.card, SHADOWS.card]}
        onPress={() =>
          router.push({
            pathname: '/add-edit',
            params: { type: 'vehicle', id: String(item.id) },
          })
        }
        activeOpacity={0.82}
      >
        <View style={styles.cardTop}>
          <View style={styles.iconBox}>
            <MaterialCommunityIcons
              name={getVehicleIcon(item.fuel_type)}
              size={26}
              color={COLORS.brandBlue}
            />
          </View>

          <View style={styles.info}>
            <Text style={styles.name}>{item.name}</Text>
            <Text style={styles.subtitle} numberOfLines={1}>
              {subtitleParts.length > 0 ? subtitleParts.join(' ') : 'Personal Vehicle'}
            </Text>
          </View>

          <View style={styles.badgesCol}>
            {item.license_plate ? (
              <View style={styles.plateBadge}>
                <Text style={styles.plateText}>{item.license_plate}</Text>
              </View>
            ) : null}
            <View style={styles.fuelPill}>
              <Text style={styles.fuelText}>{item.fuel_type || 'Gasoline'}</Text>
            </View>
          </View>
        </View>

        <View style={styles.metricsRow}>
          <TouchableOpacity
            style={styles.metric}
            onPress={() => openOdometerModal(item)}
            activeOpacity={0.7}
          >
            <Text style={styles.metricLabel}>Odometer ✎</Text>
            <Text style={[styles.metricValue, { color: COLORS.brandBlue }]}>
              {formatOdometer(item.odometer)}
            </Text>
          </TouchableOpacity>
          <View style={styles.metricDivider} />
          <View style={styles.metric}>
            <Text style={styles.metricLabel}>Total Spent</Text>
            <Text style={styles.metricValue}>{formatCurrency(totalSpent)}</Text>
          </View>
          <View style={styles.metricDivider} />
          <View style={styles.metric}>
            <Text style={styles.metricLabel}>Reminders</Text>
            <Text style={styles.metricValue}>{pendingReminders} due</Text>
          </View>
        </View>

        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={styles.actionPill}
            onPress={() => {
              setSelectedVehicleId(item.id);
              router.push('/(tabs)');
            }}
          >
            <MaterialCommunityIcons
              name="chart-box-outline"
              size={15}
              color={COLORS.brandBlue}
            />
            <Text style={styles.actionText}>Dashboard</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionPill, styles.actionPillSuccess]}
            onPress={() =>
              router.push({
                pathname: '/add-edit',
                params: { type: 'expense', vehicleId: String(item.id) },
              })
            }
          >
            <MaterialCommunityIcons
              name="plus-circle-outline"
              size={15}
              color={COLORS.success}
            />
            <Text style={[styles.actionText, { color: COLORS.success }]}>
              Expense
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.deleteBtn}
            onPress={() => confirmDelete(item)}
          >
            <MaterialCommunityIcons
              name="trash-can-outline"
              size={18}
              color={COLORS.danger}
            />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={vehicles}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={COLORS.brandBlue}
          />
        }
        renderItem={renderVehicleCard}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <View style={styles.emptyIconWrap}>
              <MaterialCommunityIcons
                name="car-off"
                size={38}
                color={COLORS.brandBlue}
              />
            </View>
            <Text style={styles.emptyTitle}>Your Garage Is Empty</Text>
            <Text style={styles.emptySub}>
              Tap + in the bottom bar or below to add your car, motorcycle, or fleet vehicle to Rydex.
            </Text>
            <TouchableOpacity
              style={styles.emptyBtn}
              onPress={() =>
                router.push({
                  pathname: '/add-edit',
                  params: { type: 'vehicle' },
                })
              }
            >
              <Text style={styles.emptyBtnText}>Add Vehicle</Text>
            </TouchableOpacity>
          </View>
        }
      />

      {/* Quick Odometer Update Modal */}
      <Modal
        visible={Boolean(odometerModalVehicle)}
        transparent
        animationType="fade"
        onRequestClose={() => setOdometerModalVehicle(null)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setOdometerModalVehicle(null)}
        >
          <Pressable style={[styles.modalCard, SHADOWS.elevated]} onPress={() => {}}>
            <Text style={styles.modalTitle}>
              Update Odometer — {odometerModalVehicle?.name}
            </Text>
            <TextInput
              style={styles.modalInput}
              value={odometerDraft}
              onChangeText={setOdometerDraft}
              keyboardType="numeric"
              placeholder="Enter km"
              placeholderTextColor={COLORS.textMuted}
            />

            <View style={styles.bumpRow}>
              {[100, 500, 1000].map((inc) => (
                <TouchableOpacity
                  key={inc}
                  style={styles.bumpChip}
                  onPress={() =>
                    setOdometerDraft(String((Number(odometerDraft) || 0) + inc))
                  }
                >
                  <Text style={styles.bumpText}>+{inc} km</Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancel}
                onPress={() => setOdometerModalVehicle(null)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalSave}
                onPress={handleSaveOdometer}
              >
                <Text style={styles.modalSaveText}>Save</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  listContent: {
    padding: 16,
    paddingBottom: 110,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: COLORS.primaryLight,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  info: {
    flex: 1,
    marginRight: 8,
  },
  name: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  badgesCol: {
    alignItems: 'flex-end',
    gap: 4,
  },
  plateBadge: {
    backgroundColor: COLORS.warningLight,
    borderWidth: 1,
    borderColor: COLORS.warning,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  plateText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.warning,
    letterSpacing: 0.5,
  },
  fuelPill: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  fuelText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.brandBlue,
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
    paddingVertical: 12,
    paddingHorizontal: 10,
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: 12,
  },
  metric: {
    flex: 1,
    alignItems: 'center',
  },
  metricDivider: {
    width: 1,
    height: 28,
    backgroundColor: COLORS.border,
  },
  metricLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  metricValue: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 3,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 12,
  },
  actionPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: COLORS.primaryLight,
  },
  actionPillSuccess: {
    backgroundColor: COLORS.successLight,
  },
  actionText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.brandBlue,
  },
  deleteBtn: {
    padding: 8,
    borderRadius: 10,
    backgroundColor: COLORS.dangerLight,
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
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 12,
  },
  modalInput: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  bumpRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  bumpChip: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
  },
  bumpText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.brandBlue,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  modalCancel: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceElevated,
    alignItems: 'center',
  },
  modalCancelText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  modalSave: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: COLORS.brandBlue,
    alignItems: 'center',
  },
  modalSaveText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.white,
  },
});
