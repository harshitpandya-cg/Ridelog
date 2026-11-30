import React, { useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import useStore from '../store/useStore';
import {
  COLORS,
  EXPENSE_CATEGORIES,
  EXPENSE_PRESETS,
  FUEL_TYPES,
  REMINDER_PRESETS,
  REPEAT_INTERVALS,
  SHADOWS,
} from '../constants/theme';
import { getTodayISO, isValidISODate } from '../utils/helpers';

// Compute an ISO date string offset from today by a given number of days
function getFutureISO(daysAhead) {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Shared Expo Router form screen with 1-tap presets for vehicles, expenses, and reminders
export default function AddEditScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const type = typeof params.type === 'string' ? params.type : 'expense';
  const itemId = params.id ? Number(params.id) : null;
  const paramVehicleId = params.vehicleId ? Number(params.vehicleId) : null;

  const vehicles = useStore((state) => state.vehicles);
  const expenses = useStore((state) => state.expenses);
  const reminders = useStore((state) => state.reminders);
  const addVehicle = useStore((state) => state.addVehicle);
  const editVehicle = useStore((state) => state.editVehicle);
  const addExpense = useStore((state) => state.addExpense);
  const editExpense = useStore((state) => state.editExpense);
  const addReminder = useStore((state) => state.addReminder);
  const editReminder = useStore((state) => state.editReminder);

  // Look up the existing record from the store when editing
  const item = useMemo(() => {
    if (!itemId) return null;
    if (type === 'vehicle') return vehicles.find((v) => v.id === itemId) || null;
    if (type === 'expense') return expenses.find((e) => e.id === itemId) || null;
    if (type === 'reminder') return reminders.find((r) => r.id === itemId) || null;
    return null;
  }, [type, itemId, vehicles, expenses, reminders]);

  const isEditing = Boolean(item);
  const defaultVehicleId =
    item?.vehicle_id || paramVehicleId || (vehicles[0] ? vehicles[0].id : null);

  // Vehicle form state
  const [name, setName] = useState(item?.name || '');
  const [make, setMake] = useState(item?.make || '');
  const [model, setModel] = useState(item?.model || '');
  const [year, setYear] = useState(item?.year ? String(item.year) : '');
  const [licensePlate, setLicensePlate] = useState(item?.license_plate || '');
  const [fuelType, setFuelType] = useState(item?.fuel_type || FUEL_TYPES[0]);

  // Shared and expense/reminder form state
  const [selectedVehicle, setSelectedVehicle] = useState(defaultVehicleId);
  const [title, setTitle] = useState(item?.title || '');
  const [category, setCategory] = useState(item?.category || EXPENSE_CATEGORIES[0].name);
  const [amount, setAmount] = useState(
    item?.amount !== undefined && item?.amount !== null ? String(item.amount) : ''
  );
  const [date, setDate] = useState(
    item?.date || item?.due_date || (type === 'reminder' ? getFutureISO(7) : getTodayISO())
  );
  const [odometer, setOdometer] = useState(
    item?.odometer !== undefined && item?.odometer !== null
      ? String(item.odometer)
      : item?.due_odometer !== undefined && item?.due_odometer !== null
      ? String(item.due_odometer)
      : ''
  );
  const [repeatInterval, setRepeatInterval] = useState(
    item?.repeat_interval || REPEAT_INTERVALS[0]
  );
  const [notes, setNotes] = useState(item?.notes || '');
  const [isSaving, setIsSaving] = useState(false);

  const headerTitle =
    {
      vehicle: isEditing ? 'Edit Vehicle' : 'Add Vehicle',
      expense: isEditing ? 'Edit Expense' : 'Log Expense',
      reminder: isEditing ? 'Edit Reminder' : 'New Reminder',
    }[type] || 'Add Item';

  // Validate form inputs and persist the record via the Zustand store
  const handleSave = async () => {
    if (isSaving) return;

    if (type === 'vehicle') {
      if (!name.trim()) {
        Alert.alert('Missing Name', 'Please enter a vehicle name.');
        return;
      }

      setIsSaving(true);
      try {
        const payload = {
          name: name.trim(),
          make: make.trim(),
          model: model.trim(),
          year: year.trim() ? Number(year.trim()) : null,
          license_plate: licensePlate.trim().toUpperCase(),
          odometer: odometer.trim() ? Number(odometer.trim()) : 0,
          fuel_type: fuelType,
        };

        if (isEditing) {
          await editVehicle(item.id, payload);
        } else {
          await addVehicle(payload);
        }
        router.back();
      } catch (error) {
        Alert.alert('Save Failed', error.message || 'Could not save vehicle.');
      } finally {
        setIsSaving(false);
      }
      return;
    }

    if (!selectedVehicle) {
      Alert.alert('No Vehicle', 'Please add and select a vehicle first.');
      return;
    }

    if (!title.trim()) {
      Alert.alert('Missing Title', 'Please enter a title.');
      return;
    }

    if (!isValidISODate(date.trim())) {
      Alert.alert('Invalid Date', 'Please use YYYY-MM-DD format (e.g. 2026-11-29).');
      return;
    }

    if (type === 'expense') {
      const parsedAmount = Number(amount);
      if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
        Alert.alert('Invalid Amount', 'Please enter an amount greater than 0.');
        return;
      }

      setIsSaving(true);
      try {
        const payload = {
          vehicle_id: selectedVehicle,
          title: title.trim(),
          category,
          amount: parsedAmount,
          date: date.trim(),
          odometer: odometer.trim() ? Number(odometer.trim()) : null,
          notes: notes.trim(),
        };

        if (isEditing) {
          await editExpense(item.id, payload);
        } else {
          await addExpense(payload);
        }
        router.back();
      } catch (error) {
        Alert.alert('Save Failed', error.message || 'Could not save expense.');
      } finally {
        setIsSaving(false);
      }
      return;
    }

    if (type === 'reminder') {
      setIsSaving(true);
      try {
        const payload = {
          vehicle_id: selectedVehicle,
          title: title.trim(),
          due_date: date.trim(),
          due_odometer: odometer.trim() ? Number(odometer.trim()) : null,
          repeat_interval: repeatInterval,
          notes: notes.trim(),
          is_completed: item?.is_completed || 0,
        };

        if (isEditing) {
          await editReminder(item.id, payload);
        } else {
          await addReminder(payload);
        }
        router.back();
      } catch (error) {
        Alert.alert('Save Failed', error.message || 'Could not save reminder.');
      } finally {
        setIsSaving(false);
      }
    }
  };

  // Render chip selector for choosing a vehicle on expense/reminder forms
  const renderVehiclePicker = () => {
    if (vehicles.length === 0) {
      return (
        <View style={styles.noticeBox}>
          <Text style={styles.noticeText}>
            Add a vehicle to your garage before logging an {type}.
          </Text>
          <TouchableOpacity
            style={styles.noticeBtn}
            onPress={() =>
              router.replace({ pathname: '/add-edit', params: { type: 'vehicle' } })
            }
          >
            <Text style={styles.noticeBtnText}>Add Vehicle Now</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <View style={styles.fieldGroup}>
        <Text style={styles.label}>Vehicle</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
        >
          {vehicles.map((vehicle) => {
            const active = selectedVehicle === vehicle.id;
            return (
              <TouchableOpacity
                key={vehicle.id}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => setSelectedVehicle(vehicle.id)}
              >
                <MaterialCommunityIcons
                  name="car"
                  size={14}
                  color={active ? COLORS.white : COLORS.brandBlue}
                />
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {vehicle.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Stack.Screen options={{ title: headerTitle }} />

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        {/* Quick presets for faster entry when creating expenses or reminders */}
        {!isEditing && type === 'expense' ? (
          <View style={styles.presetSection}>
            <Text style={styles.presetLabel}>Quick Presets</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipRow}
            >
              {EXPENSE_PRESETS.map((preset) => (
                <TouchableOpacity
                  key={preset.title}
                  style={styles.presetChip}
                  onPress={() => {
                    setTitle(preset.title);
                    setCategory(preset.category);
                  }}
                >
                  <Text style={styles.presetChipText}>{preset.title}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        ) : null}

        {!isEditing && type === 'reminder' ? (
          <View style={styles.presetSection}>
            <Text style={styles.presetLabel}>Quick Presets</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipRow}
            >
              {REMINDER_PRESETS.map((preset) => (
                <TouchableOpacity
                  key={preset.title}
                  style={styles.presetChip}
                  onPress={() => {
                    setTitle(preset.title);
                    setRepeatInterval(preset.repeat_interval);
                  }}
                >
                  <Text style={styles.presetChipText}>{preset.title}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        ) : null}

        <View style={[styles.formCard, SHADOWS.card]}>
          {type === 'vehicle' ? (
            <>
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Vehicle Name *</Text>
                <TextInput
                  style={styles.input}
                  value={name}
                  onChangeText={setName}
                  placeholder="e.g. Daily Civic"
                  placeholderTextColor={COLORS.textMuted}
                />
              </View>

              <View style={styles.rowFields}>
                <View style={[styles.fieldGroup, { flex: 1 }]}>
                  <Text style={styles.label}>Make</Text>
                  <TextInput
                    style={styles.input}
                    value={make}
                    onChangeText={setMake}
                    placeholder="Honda"
                    placeholderTextColor={COLORS.textMuted}
                  />
                </View>
                <View style={[styles.fieldGroup, { flex: 1 }]}>
                  <Text style={styles.label}>Model</Text>
                  <TextInput
                    style={styles.input}
                    value={model}
                    onChangeText={setModel}
                    placeholder="Civic"
                    placeholderTextColor={COLORS.textMuted}
                  />
                </View>
              </View>

              <View style={styles.rowFields}>
                <View style={[styles.fieldGroup, { flex: 1 }]}>
                  <Text style={styles.label}>Year</Text>
                  <TextInput
                    style={styles.input}
                    value={year}
                    onChangeText={setYear}
                    placeholder="2023"
                    keyboardType="numeric"
                    placeholderTextColor={COLORS.textMuted}
                  />
                </View>
                <View style={[styles.fieldGroup, { flex: 1 }]}>
                  <Text style={styles.label}>License Plate</Text>
                  <TextInput
                    style={styles.input}
                    value={licensePlate}
                    onChangeText={setLicensePlate}
                    placeholder="ABC-1234"
                    autoCapitalize="characters"
                    placeholderTextColor={COLORS.textMuted}
                  />
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Current Odometer</Text>
                <View style={styles.affixInputWrap}>
                  <TextInput
                    style={styles.affixInput}
                    value={odometer}
                    onChangeText={setOdometer}
                    placeholder="45000"
                    keyboardType="numeric"
                    placeholderTextColor={COLORS.textMuted}
                  />
                  <Text style={styles.affixText}>km</Text>
                </View>
              </View>

              <View style={[styles.fieldGroup, { marginBottom: 0 }]}>
                <Text style={styles.label}>Fuel Type</Text>
                <View style={styles.wrapChips}>
                  {FUEL_TYPES.map((fuel) => {
                    const active = fuelType === fuel;
                    return (
                      <TouchableOpacity
                        key={fuel}
                        style={[styles.chip, active && styles.chipActive]}
                        onPress={() => setFuelType(fuel)}
                      >
                        <Text
                          style={[styles.chipText, active && styles.chipTextActive]}
                        >
                          {fuel}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            </>
          ) : (
            <>
              {renderVehiclePicker()}

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Title *</Text>
                <TextInput
                  style={styles.input}
                  value={title}
                  onChangeText={setTitle}
                  placeholder={
                    type === 'expense'
                      ? 'e.g. Full Tank Refill or Oil Change'
                      : 'e.g. Oil Change or Tire Rotation'
                  }
                  placeholderTextColor={COLORS.textMuted}
                />
              </View>

              {type === 'expense' ? (
                <>
                  <View style={styles.fieldGroup}>
                    <Text style={styles.label}>Category</Text>
                    <View style={styles.wrapChips}>
                      {EXPENSE_CATEGORIES.map((cat) => {
                        const active = category === cat.name;
                        return (
                          <TouchableOpacity
                            key={cat.name}
                            style={[styles.chip, active && styles.chipActive]}
                            onPress={() => setCategory(cat.name)}
                          >
                            <MaterialCommunityIcons
                              name={cat.icon}
                              size={14}
                              color={active ? COLORS.white : cat.color}
                            />
                            <Text
                              style={[
                                styles.chipText,
                                active && styles.chipTextActive,
                              ]}
                            >
                              {cat.name}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>

                  <View style={styles.fieldGroup}>
                    <Text style={styles.label}>Amount *</Text>
                    <View style={styles.affixInputWrap}>
                      <Text style={styles.affixPrefix}>₹</Text>
                      <TextInput
                        style={styles.affixInput}
                        value={amount}
                        onChangeText={setAmount}
                        placeholder="0.00"
                        keyboardType="decimal-pad"
                        placeholderTextColor={COLORS.textMuted}
                      />
                    </View>
                  </View>
                </>
              ) : null}

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>
                  {type === 'reminder'
                    ? 'Due Date (YYYY-MM-DD) *'
                    : 'Date (YYYY-MM-DD) *'}
                </Text>
                <TextInput
                  style={styles.input}
                  value={date}
                  onChangeText={setDate}
                  placeholder="2026-11-29"
                  placeholderTextColor={COLORS.textMuted}
                />
                <View style={styles.quickDateRow}>
                  {type === 'expense' ? (
                    <TouchableOpacity
                      style={styles.quickDateChip}
                      onPress={() => setDate(getTodayISO())}
                    >
                      <Text style={styles.quickDateText}>Today</Text>
                    </TouchableOpacity>
                  ) : (
                    <>
                      <TouchableOpacity
                        style={styles.quickDateChip}
                        onPress={() => setDate(getFutureISO(7))}
                      >
                        <Text style={styles.quickDateText}>+7 Days</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.quickDateChip}
                        onPress={() => setDate(getFutureISO(30))}
                      >
                        <Text style={styles.quickDateText}>+30 Days</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.quickDateChip}
                        onPress={() => setDate(getFutureISO(90))}
                      >
                        <Text style={styles.quickDateText}>+90 Days</Text>
                      </TouchableOpacity>
                    </>
                  )}
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>
                  {type === 'reminder'
                    ? 'Due Odometer (optional)'
                    : 'Odometer (optional)'}
                </Text>
                <View style={styles.affixInputWrap}>
                  <TextInput
                    style={styles.affixInput}
                    value={odometer}
                    onChangeText={setOdometer}
                    placeholder="45500"
                    keyboardType="numeric"
                    placeholderTextColor={COLORS.textMuted}
                  />
                  <Text style={styles.affixText}>km</Text>
                </View>
              </View>

              {type === 'reminder' ? (
                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Repeat Interval</Text>
                  <View style={styles.wrapChips}>
                    {REPEAT_INTERVALS.map((interval) => {
                      const active = repeatInterval === interval;
                      return (
                        <TouchableOpacity
                          key={interval}
                          style={[styles.chip, active && styles.chipActive]}
                          onPress={() => setRepeatInterval(interval)}
                        >
                          <Text
                            style={[
                              styles.chipText,
                              active && styles.chipTextActive,
                            ]}
                          >
                            {interval}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              ) : null}

              <View style={[styles.fieldGroup, { marginBottom: 0 }]}>
                <Text style={styles.label}>Notes (optional)</Text>
                <TextInput
                  style={[styles.input, styles.notesInput]}
                  value={notes}
                  onChangeText={setNotes}
                  placeholder="Shop name, parts used, or extra details..."
                  multiline
                  textAlignVertical="top"
                  placeholderTextColor={COLORS.textMuted}
                />
              </View>
            </>
          )}
        </View>

        <TouchableOpacity
          style={[
            styles.saveBtn,
            SHADOWS.elevated,
            isSaving && styles.saveBtnDisabled,
          ]}
          onPress={handleSave}
          disabled={isSaving}
        >
          <Text style={styles.saveBtnText}>
            {isSaving ? 'Saving...' : isEditing ? 'Save Changes' : 'Save'}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    padding: 16,
    paddingBottom: 38,
  },
  presetSection: {
    marginBottom: 12,
  },
  presetLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  presetChip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: COLORS.primaryLight,
    borderWidth: 1,
    borderColor: COLORS.brandBlue,
  },
  presetChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.brandBlue,
  },
  formCard: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  fieldGroup: {
    marginBottom: 15,
  },
  rowFields: {
    flexDirection: 'row',
    gap: 10,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 6,
  },
  input: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    color: COLORS.text,
  },
  affixInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
  },
  affixPrefix: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textMuted,
    marginRight: 6,
  },
  affixInput: {
    flex: 1,
    paddingVertical: 11,
    fontSize: 15,
    color: COLORS.text,
  },
  affixText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textMuted,
    marginLeft: 8,
  },
  notesInput: {
    minHeight: 84,
  },
  chipRow: {
    gap: 8,
  },
  wrapChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: COLORS.surfaceElevated,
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
  quickDateRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  quickDateChip: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: COLORS.primaryLight,
  },
  quickDateText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.brandBlue,
  },
  noticeBox: {
    backgroundColor: COLORS.warningLight,
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
    alignItems: 'flex-start',
  },
  noticeText: {
    fontSize: 13,
    color: COLORS.text,
    marginBottom: 8,
  },
  noticeBtn: {
    backgroundColor: COLORS.brandBlue,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  noticeBtnText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '700',
  },
  saveBtn: {
    backgroundColor: COLORS.brandBlue,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 16,
  },
  saveBtnDisabled: {
    opacity: 0.65,
  },
  saveBtnText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '800',
  },
});
