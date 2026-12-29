import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { FileSpreadsheet, FileText, Loader2 } from 'lucide-react';
import { CATEGORY_MAP } from '../constants';
import type { BudgetLimit, CategoryId, FamilyWorkspace, ReportPeriod, TransactionRecord } from '../types';
import {
  currentMonthKey,
  currentYearKey,
  formatVND,
  formatVNDCompact,
  getMonthLabel,
  getWeekDayDates,
  isInCurrentWeek,
} from '../utils/format';
import { exportToExcel, exportToPDF } from '../utils/export';
import { CategoryIcon } from './CategoryIcon';

interface ReportsViewProps {
  family: FamilyWorkspace;
  transactions: TransactionRecord[];
  budgets: BudgetLimit[];
  darkMode: boolean;
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  family,
  transactions,
  budgets,
  darkMode,
}) => {
  const [period, setPeriod] = useState<ReportPeriod>('month');
  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportMsg, setExportMsg] = useState('');

  const monthKey = currentMonthKey();
  const yearKey = currentYearKey();

  const periodLabel =
    period === 'week'
      ? 'Tuần này'
      : period === 'month'
        ? getMonthLabel(monthKey)
        : `Năm ${yearKey}`;

  const scopedTransactions = useMemo(() => {
    return transactions.filter((tx) => {
      if (period === 'week') return isInCurrentWeek(tx.date);
      if (period === 'month') return tx.date.startsWith(monthKey);
      return tx.date.startsWith(yearKey);
    });
  }, [transactions, period, monthKey, yearKey]);

  const { totalIncome, totalExpense, chartData, categoryRows } = useMemo(() => {
    let income = 0;
    let expense = 0;
    const catTotals: Partial<Record<CategoryId, number>> = {};

    for (const tx of scopedTransactions) {
      if (tx.type === 'income') income += tx.amount;
      else {
        expense += tx.amount;
        catTotals[tx.category] = (catTotals[tx.category] || 0) + tx.amount;
      }
    }

    let series: { label: string; Chi: number; Thu: number }[] = [];

    if (period === 'week') {
      const days = getWeekDayDates();
      series = days.map((d) => {
        let dayExp = 0;
        let dayInc = 0;
        for (const tx of scopedTransactions) {
          if (tx.date === d.iso) {
            if (tx.type === 'income') dayInc += tx.amount;
            else dayExp += tx.amount;
          }
        }
        return { label: d.label, Chi: dayExp, Thu: dayInc };
      });
    } else if (period === 'month') {
      const weeks = [
        { label: 'Tuần 1', start: 1, end: 7 },
        { label: 'Tuần 2', start: 8, end: 14 },
        { label: 'Tuần 3', start: 15, end: 21 },
        { label: 'Tuần 4', start: 22, end: 31 },
      ];
      series = weeks.map((w) => {
        let wExp = 0;
        let wInc = 0;
        for (const tx of scopedTransactions) {
          const dayNum = Number(tx.date.slice(8, 10));
          if (dayNum >= w.start && dayNum <= w.end) {
            if (tx.type === 'income') wInc += tx.amount;
            else wExp += tx.amount;
          }
        }
        return { label: w.label, Chi: wExp, Thu: wInc };
      });
    } else {
      series = Array.from({ length: 12 }, (_, idx) => {
        const m = String(idx + 1).padStart(2, '0');
        let mExp = 0;
        let mInc = 0;
        for (const tx of scopedTransactions) {
          if (tx.date.slice(5, 7) === m) {
            if (tx.type === 'income') mInc += tx.amount;
            else mExp += tx.amount;
          }
        }
        return { label: `T${idx + 1}`, Chi: mExp, Thu: mInc };
      });
    }

    const rows = Object.entries(catTotals)
      .map(([cat, amount]) => {
        const id = cat as CategoryId;
        const limitObj = budgets.find((b) => b.category === id);
        const rawLimit = limitObj?.limitAmount ?? 0;
        const scaledLimit = period === 'year' ? rawLimit * 12 : period === 'week' ? Math.round(rawLimit / 4) : rawLimit;
        const share = expense > 0 ? Math.round(((amount ?? 0) / expense) * 100) : 0;
        const budgetPct = scaledLimit > 0 ? Math.round(((amount ?? 0) / scaledLimit) * 100) : 0;
        return {
          category: id,
          label: CATEGORY_MAP[id]?.label ?? id,
          color: CATEGORY_MAP[id]?.color ?? '#78716C',
          amount: amount ?? 0,
          share,
          limit: scaledLimit,
          budgetPct,
        };
      })
      .sort((a, b) => b.amount - a.amount);

    return { totalIncome: income, totalExpense: expense, chartData: series, categoryRows: rows };
  }, [scopedTransactions, period, budgets]);

  const handleExcel = async () => {
    await exportToExcel(scopedTransactions, budgets, family, periodLabel);
    setExportMsg('Đã tải xuống báo cáo Excel (.xlsx).');
    setTimeout(() => setExportMsg(''), 3000);
  };

  const handlePDF = async () => {
    setExportingPdf(true);
    try {
      await exportToPDF(scopedTransactions, budgets, family, periodLabel);
      setExportMsg('Đã tải xuống báo cáo PDF (.pdf).');
      setTimeout(() => setExportMsg(''), 3000);
    } finally {
      setExportingPdf(false);
    }
  };

  const axisColor = darkMode ? '#A8A29E' : '#78716C';
  const gridColor = darkMode ? '#292524' : '#E7E5E4';

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-stone-900 dark:text-stone-100">
            Báo cáo & Thống kê
          </h1>
          <p className="text-sm text-stone-500 dark:text-stone-400 mt-1">
            Biểu đồ thu chi chi tiết theo tuần, tháng, năm và xuất file Excel/PDF tiện lợi.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 p-1 rounded-2xl bg-stone-200/70 dark:bg-stone-800">
            {([
              { id: 'week', label: 'Tuần' },
              { id: 'month', label: 'Tháng' },
              { id: 'year', label: 'Năm' },
            ] as const).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setPeriod(item.id)}
                className={`min-h-[38px] px-4 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  period === item.id
                    ? 'bg-white dark:bg-[#17201C] text-stone-900 dark:text-stone-100 shadow-sm'
                    : 'text-stone-600 dark:text-stone-400'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* KPI Strip + Export Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-3xl bg-white dark:bg-[#17201C] border border-stone-200/80 dark:border-stone-800 p-5">
          <div className="text-xs font-medium text-stone-500 dark:text-stone-400">Thu nhập ({periodLabel})</div>
          <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums mt-1">
            {formatVND(totalIncome)}
          </div>
        </div>
        <div className="rounded-3xl bg-white dark:bg-[#17201C] border border-stone-200/80 dark:border-stone-800 p-5">
          <div className="text-xs font-medium text-stone-500 dark:text-stone-400">Chi tiêu ({periodLabel})</div>
          <div className="text-2xl font-extrabold text-orange-600 dark:text-orange-400 tabular-nums mt-1">
            {formatVND(totalExpense)}
          </div>
        </div>
        <div className="rounded-3xl bg-white dark:bg-[#17201C] border border-stone-200/80 dark:border-stone-800 p-5">
          <div className="text-xs font-medium text-stone-500 dark:text-stone-400">Còn lại / Chênh lệch</div>
          <div className="text-2xl font-extrabold text-stone-900 dark:text-stone-100 tabular-nums mt-1">
            {formatVND(totalIncome - totalExpense)}
          </div>
        </div>
        <div className="rounded-3xl bg-white dark:bg-[#17201C] border border-stone-200/80 dark:border-stone-800 p-4 flex flex-col justify-center gap-2">
          <button
            type="button"
            onClick={() => void handleExcel()}
            className="w-full min-h-[42px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Xuất file Excel (.xlsx)</span>
          </button>
          <button
            type="button"
            disabled={exportingPdf}
            onClick={() => void handlePDF()}
            className="w-full min-h-[42px] rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
          >
            {exportingPdf ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
            <span>{exportingPdf ? 'Đang tạo PDF...' : 'Xuất file PDF (.pdf)'}</span>
          </button>
        </div>
      </div>

      {exportMsg && (
        <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 text-xs font-semibold">
          {exportMsg}
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#17201C] border border-stone-200/80 dark:border-stone-800 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
              Biểu đồ thu chi · {periodLabel}
            </h2>
            <div className="flex items-center gap-3 text-xs text-stone-500 dark:text-stone-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" />
                Thu
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-orange-500 inline-block" />
                Chi
              </span>
            </div>
          </div>

          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="label" tick={{ fill: axisColor, fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fill: axisColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => formatVNDCompact(Number(v))}
                />
                <Tooltip
                  formatter={(value) => formatVND(Number(value))}
                  contentStyle={{
                    borderRadius: '16px',
                    border: '1px solid #e7e5e4',
                    backgroundColor: darkMode ? '#17201C' : '#FFFFFF',
                    color: darkMode ? '#F5F5F4' : '#1C1917',
                  }}
                />
                <Bar dataKey="Thu" fill="#10B981" radius={[8, 8, 0, 0]} maxBarSize={32} />
                <Bar dataKey="Chi" fill="#F97316" radius={[8, 8, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-3xl bg-white dark:bg-[#17201C] border border-stone-200/80 dark:border-stone-800 p-5 sm:p-6 flex flex-col">
          <h2 className="text-base font-bold text-stone-900 dark:text-stone-100 mb-2">
            Tỷ trọng danh mục chi
          </h2>
          {categoryRows.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-sm text-stone-500 dark:text-stone-400 py-12">
              Chưa có dữ liệu chi tiêu trong {periodLabel.toLowerCase()}.
            </div>
          ) : (
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryRows}
                    dataKey="amount"
                    nameKey="label"
                    innerRadius={62}
                    outerRadius={92}
                    paddingAngle={2}
                  >
                    {categoryRows.map((entry) => (
                      <Cell key={entry.category} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => formatVND(Number(value))}
                    contentStyle={{
                      borderRadius: '16px',
                      border: '1px solid #e7e5e4',
                      backgroundColor: darkMode ? '#17201C' : '#FFFFFF',
                      color: darkMode ? '#F5F5F4' : '#1C1917',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Category Detail List */}
      <section className="rounded-3xl bg-white dark:bg-[#17201C] border border-stone-200/80 dark:border-stone-800 p-5 sm:p-6">
        <h2 className="text-base font-bold text-stone-900 dark:text-stone-100 mb-4">
          Thống kê chi tiết theo danh mục
        </h2>
        {categoryRows.length === 0 ? (
          <p className="text-sm text-stone-500 dark:text-stone-400 py-4">
            Chưa phát sinh khoản chi nào trong {periodLabel.toLowerCase()}.
          </p>
        ) : (
          <div className="space-y-4">
            {categoryRows.map((row) => {
              const meta = CATEGORY_MAP[row.category] ?? CATEGORY_MAP.other;
              const isOver = row.limit > 0 && row.amount > row.limit;
              return (
                <div key={row.category} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${meta.tintLight} ${meta.tintDark}`}
                      >
                        <CategoryIcon category={row.category} className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-stone-900 dark:text-stone-100 truncate">
                          {row.label}
                        </div>
                        <div className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                          {row.share}% tổng chi
                          {row.limit > 0 ? ` · Ngân sách ${formatVNDCompact(row.limit)}` : ''}
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-sm font-bold tabular-nums text-stone-900 dark:text-stone-100">
                        {formatVND(row.amount)}
                      </div>
                      {row.limit > 0 && (
                        <div
                          className={`text-xs font-medium tabular-nums ${
                            isOver ? 'text-orange-600 dark:text-orange-400' : 'text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          {row.budgetPct}% {isOver ? '(Vượt mức)' : '(Ổn định)'}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="h-2 rounded-full bg-stone-100 dark:bg-stone-800 overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.min(100, row.limit > 0 ? row.budgetPct : row.share)}%`,
                        backgroundColor: isOver ? '#EA580C' : row.color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
