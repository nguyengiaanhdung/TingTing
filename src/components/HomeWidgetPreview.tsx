import React from 'react';
import { BellRing, TrendingDown, TrendingUp } from 'lucide-react';
import { CATEGORY_MAP, TING_TING_ICON_SRC } from '../constants';
import type { CategoryId } from '../types';
import { formatVNDCompact } from '../utils/format';

interface HomeWidgetPreviewProps {
  familyName: string;
  monthSpent: number;
  monthIncome: number;
  monthBudget: number;
  todaySpent: number;
  topCategory: { category: CategoryId; amount: number } | null;
  alertCount: number;
  darkSurface?: boolean;
}

export const HomeWidgetPreview: React.FC<HomeWidgetPreviewProps> = ({
  familyName,
  monthSpent,
  monthIncome,
  monthBudget,
  todaySpent,
  topCategory,
  alertCount,
  darkSurface = false,
}) => {
  const ratio = monthBudget > 0 ? Math.min(100, Math.round((monthSpent / monthBudget) * 100)) : 0;
  const radius = 24;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (ratio / 100) * circumference;
  const isOver = monthBudget > 0 && monthSpent > monthBudget;

  const surfaceCls = darkSurface
    ? 'bg-[#17201C] text-stone-100 border-stone-800'
    : 'bg-white text-stone-900 border-stone-200/80 dark:bg-[#17201C] dark:text-stone-100 dark:border-stone-800';

  const mutedCls = darkSurface
    ? 'text-stone-400'
    : 'text-stone-500 dark:text-stone-400';

  return (
    <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-stretch">
      {/* Small iOS Widget 2x2 */}
      <div className={`sm:col-span-5 rounded-[28px] border p-5 flex flex-col justify-between shadow-sm ${surfaceCls}`}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <img
              src={TING_TING_ICON_SRC}
              alt="Ting Ting"
              referrerPolicy="no-referrer"
              className="w-6 h-6 rounded-lg object-cover shrink-0 bg-white"
            />
            <span className="text-xs font-bold truncate">Ting Ting</span>
          </div>
          <div className="relative w-14 h-14 shrink-0">
            <svg className="w-14 h-14 -rotate-90" viewBox="0 0 60 60">
              <circle
                cx="30"
                cy="30"
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth="6"
                className={darkSurface ? 'text-stone-800' : 'text-stone-100 dark:text-stone-800'}
              />
              <circle
                cx="30"
                cy="30"
                r={radius}
                fill="none"
                stroke={isOver ? '#EA580C' : '#10B981'}
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
              />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center text-[11px] font-bold tabular-nums">
              {ratio}%
            </span>
          </div>
        </div>

        <div className="mt-4">
          <div className={`text-[11px] font-medium ${mutedCls}`}>Chi hôm nay</div>
          <div className="text-2xl font-extrabold tracking-tight text-orange-500 tabular-nums mt-0.5">
            {formatVNDCompact(todaySpent)}
          </div>
          <div className={`text-[11px] mt-1 tabular-nums ${mutedCls}`}>
            {alertCount > 0 ? `${alertCount} danh mục cần lưu ý` : 'Ngân sách đang ổn định'}
          </div>
        </div>
      </div>

      {/* Medium iOS Widget 4x2 */}
      <div className={`sm:col-span-7 rounded-[28px] border p-5 flex flex-col justify-between shadow-sm ${surfaceCls}`}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className={`text-[11px] font-medium truncate ${mutedCls}`}>{familyName}</div>
            <div className="text-lg font-extrabold tracking-tight mt-0.5">Tổng quan tháng này</div>
          </div>
          {alertCount > 0 && (
            <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-orange-600 dark:text-orange-400 shrink-0">
              <BellRing className="w-3.5 h-3.5" />
              <span>{alertCount} cảnh báo</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 mt-4">
          <div className={`rounded-2xl p-3 ${darkSurface ? 'bg-emerald-500/10' : 'bg-emerald-50 dark:bg-emerald-500/10'}`}>
            <div className="flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Thu nhập</span>
            </div>
            <div className="text-base font-extrabold text-emerald-700 dark:text-emerald-300 tabular-nums mt-1">
              {formatVNDCompact(monthIncome)}
            </div>
          </div>
          <div className={`rounded-2xl p-3 ${darkSurface ? 'bg-orange-500/10' : 'bg-orange-50 dark:bg-orange-500/10'}`}>
            <div className="flex items-center gap-1 text-[11px] font-medium text-orange-700 dark:text-orange-300">
              <TrendingDown className="w-3.5 h-3.5" />
              <span>Chi tiêu</span>
            </div>
            <div className="text-base font-extrabold text-orange-600 dark:text-orange-300 tabular-nums mt-1">
              {formatVNDCompact(monthSpent)}
            </div>
          </div>
        </div>

        <div className="mt-3 pt-3 border-t border-stone-200/70 dark:border-stone-800 flex items-center justify-between text-xs">
          <span className={mutedCls}>
            {topCategory
              ? `Chi nhiều nhất: ${CATEGORY_MAP[topCategory.category]?.label}`
              : 'Chưa có chi tiêu tháng này'}
          </span>
          {topCategory && (
            <span className="font-bold tabular-nums text-stone-900 dark:text-stone-100">
              {formatVNDCompact(topCategory.amount)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
