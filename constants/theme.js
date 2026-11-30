// Human-friendly slate-light color palette with calm indigo-teal accents inspired by the Rydex logo

export const COLORS = {
  primary: '#0F172A',
  splashBg: '#050811',
  primaryMid: '#1E293B',
  brandBlue: '#2563EB',
  brandCyan: '#0891B2',
  brandMint: '#0D9488',
  primaryLight: '#EFF6FF',
  primaryDark: '#090E1A',
  accent: '#0891B2',
  background: '#F4F7FB',
  card: '#FFFFFF',
  surfaceElevated: '#F8FAFC',
  surfaceMuted: '#E2E8F0',
  text: '#0F172A',
  textSecondary: '#334155',
  textMuted: '#64748B',
  border: '#E2E8F0',
  borderGlow: '#CBD5E1',
  success: '#059669',
  successLight: '#D1FAE5',
  warning: '#D97706',
  warningLight: '#FEF3C7',
  danger: '#E11D48',
  dangerLight: '#FFE4E6',
  white: '#FFFFFF',
};

export const SHADOWS = {
  card: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  elevated: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 12,
    elevation: 5,
  },
};

export const EXPENSE_CATEGORIES = [
  { name: 'Fuel', icon: 'gas-station', color: '#2563EB' },
  { name: 'Maintenance', icon: 'wrench', color: '#0D9488' },
  { name: 'Repair', icon: 'car-cog', color: '#E11D48' },
  { name: 'Insurance', icon: 'shield-check', color: '#6366F1' },
  { name: 'Tires', icon: 'tire', color: '#D97706' },
  { name: 'Other', icon: 'dots-horizontal-circle', color: '#64748B' },
];

export const FUEL_TYPES = ['Gasoline', 'Diesel', 'Hybrid', 'Electric'];

export const REPEAT_INTERVALS = [
  'None',
  'Every 3 Months',
  'Every 6 Months',
  'Yearly',
];

export const EXPENSE_PRESETS = [
  { title: 'Fuel Fill-Up', category: 'Fuel' },
  { title: 'Oil & Filter Change', category: 'Maintenance' },
  { title: 'Tire Service', category: 'Tires' },
  { title: 'Insurance Renewal', category: 'Insurance' },
];

export const REMINDER_PRESETS = [
  { title: 'Oil Change', repeat_interval: 'Every 6 Months' },
  { title: 'Tire Rotation', repeat_interval: 'Every 6 Months' },
  { title: 'Brake Inspection', repeat_interval: 'Yearly' },
  { title: 'Insurance Renewal', repeat_interval: 'Yearly' },
];
