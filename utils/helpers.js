import {
  COLORS,
  EXPENSE_CATEGORIES,
  FUEL_TYPES,
  REPEAT_INTERVALS,
} from '../constants/theme.js';

export { COLORS, EXPENSE_CATEGORIES, FUEL_TYPES, REPEAT_INTERVALS };

// Look up icon and color metadata for a given expense category name
export function getCategoryMeta(categoryName) {
  const found = EXPENSE_CATEGORIES.find((cat) => cat.name === categoryName);
  return found || EXPENSE_CATEGORIES[EXPENSE_CATEGORIES.length - 1];
}

// Format a numeric value as an Indian Rupee currency string (e.g. "₹1,250.50")
export function formatCurrency(amount) {
  const value = Number(amount) || 0;
  return `₹${value.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

// Format a mileage/odometer reading with unit suffix
export function formatOdometer(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric < 0) return '0 km';
  return `${numeric.toLocaleString('en-IN')} km`;
}

// Return today's local date in YYYY-MM-DD format
export function getTodayISO() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Parse a YYYY-MM-DD string safely into a local Date at midnight
export function parseISODate(dateString) {
  if (!dateString || typeof dateString !== 'string') return null;
  const parts = dateString.slice(0, 10).split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

// Format an ISO date string into a readable short date (e.g. "Nov 28, 2026")
export function formatDate(dateString) {
  const parsed = parseISODate(dateString);
  if (!parsed) return dateString || 'No date';
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

// Calculate whole calendar days between today and a target YYYY-MM-DD date
export function getDaysUntil(dateString) {
  const target = parseISODate(dateString);
  if (!target) return null;
  const today = parseISODate(getTodayISO());
  const diffMs = target.getTime() - today.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

// Compute status label and badge colors for a maintenance reminder
export function getReminderStatus(reminder) {
  if (reminder.is_completed) {
    return {
      label: 'Completed',
      color: COLORS.success,
      backgroundColor: COLORS.successLight,
      isOverdue: false,
      isDueSoon: false,
    };
  }

  const daysLeft = getDaysUntil(reminder.due_date);
  if (daysLeft === null) {
    return {
      label: 'Scheduled',
      color: COLORS.brandCyan,
      backgroundColor: COLORS.primaryLight,
      isOverdue: false,
      isDueSoon: false,
    };
  }

  if (daysLeft < 0) {
    const overdueDays = Math.abs(daysLeft);
    return {
      label: `${overdueDays}d overdue`,
      color: COLORS.danger,
      backgroundColor: COLORS.dangerLight,
      isOverdue: true,
      isDueSoon: false,
    };
  }

  if (daysLeft === 0) {
    return {
      label: 'Due today',
      color: COLORS.warning,
      backgroundColor: COLORS.warningLight,
      isOverdue: false,
      isDueSoon: true,
    };
  }

  if (daysLeft <= 7) {
    return {
      label: `Due in ${daysLeft}d`,
      color: COLORS.warning,
      backgroundColor: COLORS.warningLight,
      isOverdue: false,
      isDueSoon: true,
    };
  }

  return {
    label: `In ${daysLeft}d`,
    color: COLORS.brandCyan,
    backgroundColor: COLORS.primaryLight,
    isOverdue: false,
    isDueSoon: false,
  };
}

// Aggregate expense totals over the most recent N months for bar chart display
export function getMonthlySpendingData(expenses, monthsCount = 6) {
  const now = new Date();
  const buckets = [];

  for (let i = monthsCount - 1; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleDateString('en-US', { month: 'short' });
    buckets.push({ key, label, total: 0 });
  }

  for (const expense of expenses) {
    if (!expense.date) continue;
    const monthKey = expense.date.slice(0, 7);
    const bucket = buckets.find((b) => b.key === monthKey);
    if (bucket) {
      bucket.total += Number(expense.amount) || 0;
    }
  }

  const maxTotal = Math.max(...buckets.map((b) => b.total), 0);
  return buckets.map((b) => ({
    ...b,
    ratio: maxTotal > 0 ? b.total / maxTotal : 0,
  }));
}

// Group expenses by category and compute totals and percentage shares
export function getCategoryBreakdown(expenses) {
  const totalsMap = {};
  let grandTotal = 0;

  for (const expense of expenses) {
    const category = expense.category || 'Other';
    const amount = Number(expense.amount) || 0;
    totalsMap[category] = (totalsMap[category] || 0) + amount;
    grandTotal += amount;
  }

  return Object.entries(totalsMap)
    .map(([category, total]) => {
      const meta = getCategoryMeta(category);
      return {
        category,
        total,
        percentage: grandTotal > 0 ? Math.round((total / grandTotal) * 100) : 0,
        color: meta.color,
        icon: meta.icon,
      };
    })
    .sort((a, b) => b.total - a.total);
}

// Validate a YYYY-MM-DD date string
export function isValidISODate(dateString) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateString || '')) return false;
  const parsed = parseISODate(dateString);
  if (!parsed) return false;
  const [y, m, d] = dateString.split('-').map(Number);
  return (
    parsed.getFullYear() === y &&
    parsed.getMonth() === m - 1 &&
    parsed.getDate() === d
  );
}
