import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Camera,
  Cloud,
  Plus,
  Search,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { CATEGORY_MAP } from '../constants';
import type { BudgetLimit, CategoryId, FamilyWorkspace, NavTab, OverviewBgConfig, TransactionRecord, TransactionType } from '../types';
import { resolveOverviewBgSrc } from '../utils/background';
import { currentMonthKey, formatDateVN, formatVND, getMonthLabel, todayISO } from '../utils/format';
import { CategoryIcon } from './CategoryIcon';
import { HomeWidgetPreview } from './HomeWidgetPreview';

interface OverviewViewProps {
  family: FamilyWorkspace;
  transactions: TransactionRecord[];
  budgets: BudgetLimit[];
  overviewBg: OverviewBgConfig;
  isCloudMode: boolean;
  syncState: 'local' | 'connecting' | 'synced' | 'error';
  onOpenAdd: (type: TransactionType) => void;
  onEditTransaction: (tx: TransactionRecord) => void;
  onNavigate: (tab: NavTab) => void;
  onSeedSample: () => Promise<void>;
  onSignIn: () => Promise<{ ok: boolean; message?: string }>;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  family,
  transactions,
  budgets,
  overviewBg,
  isCloudMode,
  syncState,
  onOpenAdd,
  onEditTransaction,
  onNavigate,
  onSeedSample,
  onSignIn,
}) => {
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'expense' | 'income'>('all');
  const [seeding, setSeeding] = useState(false);

  const monthKey = currentMonthKey();
  const today = todayISO();

  const stats = useMemo(() => {
    let monthIncome = 0;
    let monthSpent = 0;
    let todaySpent = 0;
    const catTotals: Partial<Record<CategoryId, number>> = {};

    for (const tx of transactions) {
      if (tx.date.startsWith(monthKey)) {
        if (tx.type === 'income') {
          monthIncome += tx.amount;
        } else {
          monthSpent += tx.amount;
          catTotals[tx.category] = (catTotals[tx.category] || 0) + tx.amount;
        }
      }
      if (tx.date === today && tx.type === 'expense') {
        todaySpent += tx.amount;
      }
    }

    const alerts = budgets
      .map((b) => {
        const spent = catTotals[b.category] || 0;
        const pct = b.limitAmount > 0 ? Math.round((spent / b.limitAmount) * 100) : 0;
        return { ...b, spent, pct, over: b.limitAmount > 0 && spent > b.limitAmount };
      })
      .filter((a) => a.limitAmount > 0 && a.pct >= a.alertThreshold)
      .sort((a, b) => b.pct - a.pct);

    let topCategory: { category: CategoryId; amount: number } | null = null;
    for (const [cat, amount] of Object.entries(catTotals)) {
      if (!topCategory || (amount ?? 0) > topCategory.amount) {
        topCategory = { category: cat as CategoryId, amount: amount ?? 0 };
      }
    }

    return {
      monthIncome,
      monthSpent,
      balance: monthIncome - monthSpent,
      todaySpent,
      alerts,
      topCategory,
    };
  }, [transactions, budgets, monthKey, today]);

  const filteredTx = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions
      .filter((tx) => (filterType === 'all' ? true : tx.type === filterType))
      .filter((tx) => {
        if (!q) return true;
        return (
          tx.title.toLowerCase().includes(q) ||
          tx.receiptMerchant.toLowerCase().includes(q) ||
          tx.memberName.toLowerCase().includes(q) ||
          (CATEGORY_MAP[tx.category]?.label.toLowerCase().includes(q) ?? false)
        );
      })
      .slice(0, 12);
  }, [transactions, filterType, search]);

  const totalBudgetPct =
    family.monthlyBudget > 0 ? Math.min(100, Math.round((stats.monthSpent / family.monthlyBudget) * 100)) : 0;

  const heroBgSrc = resolveOverviewBgSrc(overviewBg);
  const heroAlpha = Math.min(0.85, Math.max(0.25, overviewBg.overlayOpacity / 100));

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top 2-column Hero on Desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div
          className={`lg:col-span-7 relative rounded-3xl overflow-hidden min-h-[250px] flex flex-col justify-between text-white shadow-sm ${
            heroBgSrc
              ? 'bg-stone-900'
              : 'bg-gradient-to-br from-orange-500 via-orange-600 to-emerald-600'
          }`}
        >
          {heroBgSrc && (
            <img
              src={heroBgSrc}
              alt="Hình nền Tổng quan Ting Ting"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover object-center"
            />
          )}
          <div
            className="absolute inset-0"
            style={{
              background: heroBgSrc
                ? `linear-gradient(to top, rgba(0,0,0,${Math.min(0.92, heroAlpha + 0.18)}), rgba(0,0,0,${heroAlpha * 0.72}) 55%, rgba(0,0,0,${heroAlpha * 0.45}))`
                : `rgba(0,0,0,${heroAlpha * 0.25})`,
            }}
          />

          <div className="relative z-10 p-5 sm:p-6 flex items-start justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-white/80">
                {getMonthLabel(monthKey)} · {family.name}
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-1 tabular-nums">
                {formatVND(stats.balance)}
              </h1>
              <div className="text-xs text-white/80 mt-0.5">Chênh lệch thu chi tháng này</div>
            </div>

            {!isCloudMode ? (
              <button
                type="button"
                onClick={() => void onSignIn()}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-md text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Cloud className="w-3.5 h-3.5" />
                <span>Đồng bộ gia đình</span>
              </button>
            ) : (
              <span className="text-xs font-medium text-emerald-200 whitespace-nowrap shrink-0">
                {syncState === 'synced' ? 'Đã đồng bộ đám mây' : 'Đang đồng bộ...'}
              </span>
            )}
          </div>

          <div className="relative z-10 p-5 sm:p-6 pt-0 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-black/35 backdrop-blur-md p-3 border border-white/10">
                <div className="flex items-center gap-1 text-xs text-emerald-300 font-medium">
                  <ArrowUpRight className="w-4 h-4" />
                  <span>Tổng thu</span>
                </div>
                <div className="text-base sm:text-lg font-bold tabular-nums mt-0.5">
                  {formatVND(stats.monthIncome)}
                </div>
              </div>
              <div className="rounded-2xl bg-black/35 backdrop-blur-md p-3 border border-white/10">
                <div className="flex items-center gap-1 text-xs text-orange-300 font-medium">
                  <ArrowDownRight className="w-4 h-4" />
                  <span>Tổng chi</span>
                </div>
                <div className="text-base sm:text-lg font-bold tabular-nums mt-0.5">
                  {formatVND(stats.monthSpent)}
                </div>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs text-white/85 mb-1.5">
                <span>Tiến độ ngân sách tháng ({formatVND(family.monthlyBudget)})</span>
                <span className="font-bold tabular-nums">{totalBudgetPct}%</span>
              </div>
              <div className="h-2 rounded-full bg-white/20 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    family.monthlyBudget > 0 && stats.monthSpent > family.monthlyBudget
                      ? 'bg-orange-500'
                      : 'bg-emerald-400'
                  }`}
                  style={{ width: `${totalBudgetPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Quick Action Hub */}
        <div className="lg:col-span-5 rounded-3xl bg-white dark:bg-[#17201C] border border-stone-200/80 dark:border-stone-800 p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
              Thao tác nhanh
            </h2>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
              Ghi chép hoặc chụp hóa đơn tự động bằng AI chỉ trong vài giây.
            </p>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => onNavigate('scan')}
              className="w-full flex items-center justify-between gap-3 min-h-[54px] px-4 rounded-2xl bg-orange-500 hover:bg-orange-600 text-white font-semibold text-sm transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2.5">
                <Camera className="w-5 h-5" />
                <span>Quét hóa đơn tự động bằng AI</span>
              </span>
              <Sparkles className="w-4 h-4 opacity-90" />
            </button>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onOpenAdd('expense')}
                className="flex items-center justify-center gap-1.5 min-h-[48px] px-3 rounded-2xl bg-orange-50 hover:bg-orange-100 dark:bg-orange-500/15 dark:hover:bg-orange-500/25 text-orange-700 dark:text-orange-300 font-semibold text-sm transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Thêm chi tiêu</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenAdd('income')}
                className="flex items-center justify-center gap-1.5 min-h-[48px] px-3 rounded-2xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 font-semibold text-sm transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Thêm thu nhập</span>
              </button>
            </div>
          </div>

          <div className="pt-3 border-t border-stone-100 dark:border-stone-800 flex items-center justify-between text-xs">
            <span className="text-stone-500 dark:text-stone-400">Chi tiêu hôm nay</span>
            <span className="font-bold text-stone-900 dark:text-stone-100 tabular-nums">
              {formatVND(stats.todaySpent)}
            </span>
          </div>
        </div>
      </div>

      {/* Budget Alert Banner */}
      {stats.alerts.length > 0 && (
        <div className="rounded-3xl bg-orange-50 dark:bg-orange-500/10 border border-orange-200 dark:border-orange-500/30 p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-orange-500 text-white flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-orange-900 dark:text-orange-200">
                  Cảnh báo ngân sách ({stats.alerts.length} danh mục)
                </h3>
                <div className="mt-1 space-y-1">
                  {stats.alerts.slice(0, 3).map((a) => (
                    <p key={a.category} className="text-xs text-orange-800 dark:text-orange-300 tabular-nums">
                      {CATEGORY_MAP[a.category]?.label}: đã chi {formatVND(a.spent)} / {formatVND(a.limitAmount)} ({a.pct}% — {a.over ? 'Đã vượt ngân sách' : 'Sắp chạm trần'})
                    </p>
                  ))}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('family')}
              className="text-xs font-bold text-orange-700 dark:text-orange-300 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Điều chỉnh
            </button>
          </div>
        </div>
      )}

      {/* Main Content Split: Transactions + Widget Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Recent Transactions */}
        <section className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#17201C] border border-stone-200/80 dark:border-stone-800 overflow-hidden">
          <div className="p-5 border-b border-stone-100 dark:border-stone-800 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
                Giao dịch gần đây
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('reports')}
                className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline whitespace-nowrap cursor-pointer"
              >
                Xem báo cáo
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Tìm kiếm giao dịch, cửa hàng..."
                  className="w-full min-h-[42px] pl-10 pr-3 rounded-xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              <div className="flex items-center gap-1 p-1 rounded-xl bg-stone-100 dark:bg-stone-800 shrink-0">
                {([
                  { id: 'all', label: 'Tất cả' },
                  { id: 'expense', label: 'Chi' },
                  { id: 'income', label: 'Thu' },
                ] as const).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilterType(tab.id)}
                    className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      filterType === tab.id
                        ? 'bg-white dark:bg-[#17201C] text-stone-900 dark:text-stone-100 shadow-sm'
                        : 'text-stone-600 dark:text-stone-400'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {filteredTx.length === 0 ? (
            <div className="p-10 text-center">
              <div className="w-12 h-12 rounded-2xl bg-stone-100 dark:bg-stone-800 text-stone-400 flex items-center justify-center mx-auto mb-3">
                <Wallet className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                {transactions.length === 0 ? 'Chưa có giao dịch nào' : 'Không tìm thấy giao dịch phù hợp'}
              </h3>
              <p className="text-xs text-stone-500 dark:text-stone-400 mt-1 max-w-xs mx-auto">
                {transactions.length === 0
                  ? 'Hãy thêm khoản chi đầu tiên, quét hóa đơn AI hoặc nạp vài giao dịch mẫu để xem thử biểu đồ.'
                  : 'Thử thay đổi từ khóa tìm kiếm hoặc bộ lọc Thu/Chi.'}
              </p>
              {transactions.length === 0 && (
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenAdd('expense')}
                    className="min-h-[42px] px-4 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
                  >
                    Thêm giao dịch
                  </button>
                  <button
                    type="button"
                    disabled={seeding}
                    onClick={async () => {
                      setSeeding(true);
                      await onSeedSample();
                      setSeeding(false);
                    }}
                    className="min-h-[42px] px-4 rounded-xl border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300 text-xs font-semibold hover:bg-stone-50 dark:hover:bg-stone-800 cursor-pointer disabled:opacity-60"
                  >
                    {seeding ? 'Đang thêm...' : 'Thêm dữ liệu mẫu'}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="divide-y divide-stone-100 dark:divide-stone-800/80">
              {filteredTx.map((tx) => {
                const meta = CATEGORY_MAP[tx.category] ?? CATEGORY_MAP.other;
                return (
                  <button
                    key={tx.id}
                    type="button"
                    onClick={() => onEditTransaction(tx)}
                    className="w-full flex items-center gap-3.5 px-5 py-3.5 hover:bg-stone-50 dark:hover:bg-stone-800/40 text-left transition-colors cursor-pointer"
                  >
                    <div
                      className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${meta.tintLight} ${meta.tintDark}`}
                    >
                      <CategoryIcon category={tx.category} className="w-5 h-5" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold text-stone-900 dark:text-stone-100 truncate">
                        {tx.title}
                      </div>
                      <div className="text-xs text-stone-500 dark:text-stone-400 truncate mt-0.5">
                        {meta.label} · {formatDateVN(tx.date)} · {tx.memberName}
                        {tx.source === 'ai_scan' ? ' · Quét AI' : ''}
                      </div>
                    </div>

                    <div
                      className={`text-sm font-bold tabular-nums shrink-0 ${
                        tx.type === 'income'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-orange-600 dark:text-orange-400'
                      }`}
                    >
                      {tx.type === 'income' ? '+' : '-'}
                      {formatVND(tx.amount)}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Home Screen Widget Live Preview */}
        <section className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
              Widget màn hình chính
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="text-xs font-semibold text-orange-600 dark:text-orange-400 hover:underline cursor-pointer"
            >
              Tùy chỉnh
            </button>
          </div>
          <HomeWidgetPreview
            familyName={family.name}
            monthSpent={stats.monthSpent}
            monthIncome={stats.monthIncome}
            monthBudget={family.monthlyBudget}
            todaySpent={stats.todaySpent}
            topCategory={stats.topCategory}
            alertCount={stats.alerts.length}
          />
        </section>
      </div>
    </div>
  );
};
