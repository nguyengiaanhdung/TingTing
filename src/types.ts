export type TransactionType = 'expense' | 'income';

export type CategoryId =
  | 'food'
  | 'groceries'
  | 'utilities'
  | 'transport'
  | 'health'
  | 'education'
  | 'shopping'
  | 'entertainment'
  | 'housing'
  | 'salary'
  | 'other';

export type BudgetCategoryId = Exclude<CategoryId, 'salary'>;

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  color: string;
  tintLight: string;
  tintDark: string;
  iconName: string;
}

export interface TransactionRecord {
  id: string;
  familyId: string;
  type: TransactionType;
  amount: number;
  category: CategoryId;
  title: string;
  note: string;
  date: string; // YYYY-MM-DD
  memberId: string;
  memberName: string;
  receiptMerchant: string;
  source: 'manual' | 'ai_scan';
  createdAtMs: number;
}

export interface BudgetLimit {
  category: BudgetCategoryId;
  limitAmount: number;
  alertThreshold: number; // 10 - 100
}

export interface FamilyMember {
  uid: string;
  displayName: string;
  role: 'owner' | 'member';
  avatarColor: string;
  joinedAtMs: number;
}

export interface FamilyWorkspace {
  id: string;
  name: string;
  inviteCode: string;
  ownerId: string;
  monthlyBudget: number;
  currency: 'VND';
}

export interface ScannedReceipt {
  merchant: string;
  title: string;
  amount: number;
  date: string;
  category: CategoryId;
  note: string;
  confidence: 'high' | 'medium' | 'low';
  items: { name: string; price: number }[];
}

export type NavTab = 'overview' | 'scan' | 'reports' | 'family' | 'settings';
export type ReportPeriod = 'week' | 'month' | 'year';

export interface SecuritySettings {
  pinEnabled: boolean;
  pinHash: string;
  pinLength: 4 | 6;
  biometricEnabled: boolean;
  biometricCredentialId: string;
  autoLockOnHide: boolean;
}

export interface OverviewBgConfig {
  mode: 'preset' | 'custom' | 'gradient';
  presetId: string;
  customDataUrl: string;
  overlayOpacity: number; // 25 - 85
}
