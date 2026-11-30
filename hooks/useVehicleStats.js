import { useMemo } from 'react';
import useStore from '../store/useStore';
import {
  getCategoryBreakdown,
  getMonthlySpendingData,
  getReminderStatus,
} from '../utils/helpers';

// Compute filtered expenses, reminders, dashboard totals, and rich chart details for the active vehicle
export default function useVehicleStats() {
  const vehicles = useStore((state) => state.vehicles);
  const expenses = useStore((state) => state.expenses);
  const reminders = useStore((state) => state.reminders);
  const selectedVehicleId = useStore((state) => state.selectedVehicleId);
  const syncStatus = useStore((state) => state.syncStatus);

  const selectedVehicle = useMemo(
    () => vehicles.find((v) => v.id === selectedVehicleId) || null,
    [vehicles, selectedVehicleId]
  );

  const filteredExpenses = useMemo(() => {
    if (!selectedVehicleId) return expenses;
    return expenses.filter((e) => e.vehicle_id === selectedVehicleId);
  }, [expenses, selectedVehicleId]);

  const filteredReminders = useMemo(() => {
    if (!selectedVehicleId) return reminders;
    return reminders.filter((r) => r.vehicle_id === selectedVehicleId);
  }, [reminders, selectedVehicleId]);

  const stats = useMemo(() => {
    const now = new Date();
    const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    let totalSpent = 0;
    let monthSpent = 0;

    for (const item of filteredExpenses) {
      const amount = Number(item.amount) || 0;
      totalSpent += amount;
      if (item.date && item.date.startsWith(currentMonthKey)) {
        monthSpent += amount;
      }
    }

    const avgExpense =
      filteredExpenses.length > 0 ? totalSpent / filteredExpenses.length : 0;

    const pendingReminders = filteredReminders.filter((r) => !r.is_completed);
    const overdueCount = pendingReminders.filter(
      (r) => getReminderStatus(r).isOverdue
    ).length;
    const dueSoonCount = pendingReminders.filter(
      (r) => getReminderStatus(r).isDueSoon
    ).length;
    const completedCount = filteredReminders.filter((r) => Boolean(r.is_completed)).length;

    return {
      totalSpent,
      monthSpent,
      avgExpense,
      pendingCount: pendingReminders.length,
      overdueCount,
      dueSoonCount,
      completedCount,
    };
  }, [filteredExpenses, filteredReminders]);

  // Enrich each monthly bucket with entry count and top category for interactive chart inspection
  const monthlyData = useMemo(() => {
    const base = getMonthlySpendingData(filteredExpenses, 6);
    return base.map((bucket) => {
      const monthItems = filteredExpenses.filter(
        (e) => e.date && e.date.startsWith(bucket.key)
      );
      const catTotals = {};
      for (const item of monthItems) {
        const cat = item.category || 'Other';
        catTotals[cat] = (catTotals[cat] || 0) + (Number(item.amount) || 0);
      }
      const topEntry = Object.entries(catTotals).sort((a, b) => b[1] - a[1])[0];
      return {
        ...bucket,
        count: monthItems.length,
        topCategory: topEntry ? topEntry[0] : null,
      };
    });
  }, [filteredExpenses]);

  const sixMonthTotal = useMemo(
    () => monthlyData.reduce((sum, bucket) => sum + bucket.total, 0),
    [monthlyData]
  );

  const categoryData = useMemo(
    () => getCategoryBreakdown(filteredExpenses),
    [filteredExpenses]
  );

  const upcomingReminders = useMemo(
    () => filteredReminders.filter((r) => !r.is_completed).slice(0, 3),
    [filteredReminders]
  );

  const recentExpenses = useMemo(
    () => filteredExpenses.slice(0, 4),
    [filteredExpenses]
  );

  return {
    vehicles,
    selectedVehicle,
    filteredExpenses,
    filteredReminders,
    stats,
    monthlyData,
    sixMonthTotal,
    categoryData,
    upcomingReminders,
    recentExpenses,
    syncStatus,
  };
}
