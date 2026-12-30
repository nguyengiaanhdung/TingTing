import type { BudgetCategoryId, BudgetLimit, CategoryId, CategoryMeta, OverviewBgConfig, TransactionRecord } from './types';

export const FAMILY_BANNER_SRC = '/src/assets/images/family_finance_banner_1798190484060.jpg';
export const TING_TING_ICON_SRC = '/src/assets/images/ting_ting_icon_1798190483082.jpg';

export interface OverviewBgPreset {
  id: string;
  label: string;
  src: string;
  isGradient?: boolean;
}

export const OVERVIEW_BG_PRESETS: OverviewBgPreset[] = [
  { id: 'family', label: 'Gia đình ấm áp', src: FAMILY_BANNER_SRC },
  { id: 'nature', label: 'Thiên nhiên xanh', src: '/src/assets/images/bg_green_nature_1798521803523.jpg' },
  { id: 'cozy', label: 'Góc nhà tối giản', src: '/src/assets/images/bg_cozy_home_1798521804645.jpg' },
  { id: 'sunset', label: 'Hoàng hôn cam', src: '/src/assets/images/bg_sunset_terrace_1798521804903.jpg' },
  { id: 'gradient', label: 'Cam – Xanh lá', src: '', isGradient: true },
];

export const DEFAULT_OVERVIEW_BG: OverviewBgConfig = {
  mode: 'preset',
  presetId: 'family',
  customDataUrl: '',
  overlayOpacity: 60,
};

export const CATEGORIES: CategoryMeta[] = [
  { id: 'food', label: 'Ăn uống', color: '#F97316', tintLight: 'bg-orange-50 text-orange-700', tintDark: 'dark:bg-orange-500/15 dark:text-orange-300', iconName: 'Utensils' },
  { id: 'groceries', label: 'Đi chợ & Siêu thị', color: '#10B981', tintLight: 'bg-emerald-50 text-emerald-700', tintDark: 'dark:bg-emerald-500/15 dark:text-emerald-300', iconName: 'ShoppingBasket' },
  { id: 'utilities', label: 'Điện nước & Mạng', color: '#EA580C', tintLight: 'bg-amber-50 text-amber-700', tintDark: 'dark:bg-amber-500/15 dark:text-amber-300', iconName: 'Zap' },
  { id: 'transport', label: 'Đi lại & Xăng xe', color: '#059669', tintLight: 'bg-teal-50 text-teal-700', tintDark: 'dark:bg-teal-500/15 dark:text-teal-300', iconName: 'Car' },
  { id: 'health', label: 'Sức khỏe', color: '#0D9488', tintLight: 'bg-cyan-50 text-cyan-700', tintDark: 'dark:bg-cyan-500/15 dark:text-cyan-300', iconName: 'HeartPulse' },
  { id: 'education', label: 'Học tập', color: '#16A34A', tintLight: 'bg-green-50 text-green-700', tintDark: 'dark:bg-green-500/15 dark:text-green-300', iconName: 'GraduationCap' },
  { id: 'shopping', label: 'Mua sắm', color: '#FB923C', tintLight: 'bg-orange-50 text-orange-700', tintDark: 'dark:bg-orange-500/15 dark:text-orange-300', iconName: 'ShoppingBag' },
  { id: 'entertainment', label: 'Giải trí', color: '#D97706', tintLight: 'bg-yellow-50 text-yellow-700', tintDark: 'dark:bg-yellow-500/15 dark:text-yellow-300', iconName: 'Film' },
  { id: 'housing', label: 'Nhà cửa', color: '#15803D', tintLight: 'bg-emerald-50 text-emerald-800', tintDark: 'dark:bg-emerald-500/15 dark:text-emerald-300', iconName: 'Home' },
  { id: 'salary', label: 'Thu nhập / Lương', color: '#10B981', tintLight: 'bg-emerald-50 text-emerald-700', tintDark: 'dark:bg-emerald-500/15 dark:text-emerald-300', iconName: 'Wallet' },
  { id: 'other', label: 'Khác', color: '#78716C', tintLight: 'bg-stone-100 text-stone-700', tintDark: 'dark:bg-stone-700/40 dark:text-stone-300', iconName: 'MoreHorizontal' },
];

export const CATEGORY_MAP: Record<CategoryId, CategoryMeta> = CATEGORIES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<CategoryId, CategoryMeta>,
);

export const EXPENSE_CATEGORIES: CategoryId[] = [
  'food',
  'groceries',
  'utilities',
  'transport',
  'health',
  'education',
  'shopping',
  'entertainment',
  'housing',
  'other',
];

export const BUDGET_CATEGORIES: BudgetCategoryId[] = [
  'food',
  'groceries',
  'utilities',
  'transport',
  'health',
  'education',
  'shopping',
  'entertainment',
  'housing',
  'other',
];

export const DEFAULT_BUDGETS: BudgetLimit[] = [
  { category: 'food', limitAmount: 4500000, alertThreshold: 80 },
  { category: 'groceries', limitAmount: 5500000, alertThreshold: 80 },
  { category: 'utilities', limitAmount: 2000000, alertThreshold: 85 },
  { category: 'transport', limitAmount: 1800000, alertThreshold: 80 },
  { category: 'health', limitAmount: 1500000, alertThreshold: 80 },
  { category: 'education', limitAmount: 3000000, alertThreshold: 85 },
  { category: 'shopping', limitAmount: 2500000, alertThreshold: 80 },
  { category: 'entertainment', limitAmount: 1200000, alertThreshold: 80 },
  { category: 'housing', limitAmount: 6000000, alertThreshold: 90 },
  { category: 'other', limitAmount: 1000000, alertThreshold: 80 },
];

export const AVATAR_COLORS = ['#F97316', '#10B981', '#EA580C', '#059669', '#D97706', '#0D9488'];

export function createSampleTransactions(familyId: string, memberId: string, memberName: string): TransactionRecord[] {
  const now = new Date();
  const fmt = (daysAgo: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() - daysAgo);
    return d.toISOString().slice(0, 10);
  };
  return [
    {
      id: `sample-${Date.now()}-1`,
      familyId,
      type: 'income',
      amount: 28000000,
      category: 'salary',
      title: 'Lương tháng gia đình',
      note: 'Tổng thu nhập chuyển khoản đầu tháng',
      date: fmt(10),
      memberId,
      memberName,
      receiptMerchant: 'EmMay JSC',
      source: 'manual',
      createdAtMs: Date.now() - 864000000,
    },
    {
      id: `sample-${Date.now()}-2`,
      familyId,
      type: 'expense',
      amount: 1450000,
      category: 'groceries',
      title: 'Siêu thị WinMart cuối tuần',
      note: 'Rau củ, thịt cá, sữa tươi cho cả tuần',
      date: fmt(4),
      memberId,
      memberName,
      receiptMerchant: 'WinMart+',
      source: 'ai_scan',
      createdAtMs: Date.now() - 345600000,
    },
    {
      id: `sample-${Date.now()}-3`,
      familyId,
      type: 'expense',
      amount: 620000,
      category: 'food',
      title: 'Ăn tối cả nhà',
      note: 'Cơm niêu gia đình',
      date: fmt(2),
      memberId,
      memberName,
      receiptMerchant: 'Cơm Niêu Sài Gòn',
      source: 'ai_scan',
      createdAtMs: Date.now() - 172800000,
    },
    {
      id: `sample-${Date.now()}-4`,
      familyId,
      type: 'expense',
      amount: 1850000,
      category: 'utilities',
      title: 'Tiền điện & Internet tháng này',
      note: 'Thanh toán qua ví điện tử',
      date: fmt(1),
      memberId,
      memberName,
      receiptMerchant: 'EVN & FPT',
      source: 'manual',
      createdAtMs: Date.now() - 86400000,
    },
    {
      id: `sample-${Date.now()}-5`,
      familyId,
      type: 'expense',
      amount: 380000,
      category: 'transport',
      title: 'Đổ xăng xe gia đình',
      note: 'Petrolimex',
      date: fmt(0),
      memberId,
      memberName,
      receiptMerchant: 'Petrolimex',
      source: 'manual',
      createdAtMs: Date.now() - 3600000,
    },
  ];
}
