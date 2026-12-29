import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  Cloud,
  Copy,
  Download,
  LogIn,
  Upload,
  UserPlus,
  Users,
} from 'lucide-react';
import { CATEGORY_MAP } from '../constants';
import type { BudgetCategoryId, BudgetLimit, FamilyMember, FamilyWorkspace, TransactionRecord } from '../types';
import { currentMonthKey, formatVND } from '../utils/format';
import { exportBackupJSON } from '../utils/export';
import { CategoryIcon } from './CategoryIcon';

interface FamilyBudgetsViewProps {
  family: FamilyWorkspace;
  members: FamilyMember[];
  budgets: BudgetLimit[];
  transactions: TransactionRecord[];
  isCloudMode: boolean;
  busyAction: boolean;
  onSignIn: () => Promise<{ ok: boolean; message?: string }>;
  onUpdateFamily: (name: string, monthlyBudget: number) => Promise<void>;
  onUpdateBudget: (category: BudgetCategoryId, limitAmount: number, alertThreshold: number) => Promise<void>;
  onJoinFamily: (code: string) => Promise<{ ok: boolean; message: string }>;
  onImportBackup: (text: string) => Promise<{ ok: boolean; message: string }>;
}

export const FamilyBudgetsView: React.FC<FamilyBudgetsViewProps> = ({
  family,
  members,
  budgets,
  transactions,
  isCloudMode,
  busyAction,
  onSignIn,
  onUpdateFamily,
  onUpdateBudget,
  onJoinFamily,
  onImportBackup,
}) => {
  const [familyName, setFamilyName] = useState(family.name);
  const [monthlyBudget, setMonthlyBudget] = useState(String(family.monthlyBudget));
  const [inviteInput, setInviteInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const monthKey = currentMonthKey();

  const spentByCategory = useMemo(() => {
    const map: Record<string, number> = {};
    for (const tx of transactions) {
      if (tx.type === 'expense' && tx.date.startsWith(monthKey)) {
        map[tx.category] = (map[tx.category] || 0) + tx.amount;
      }
    }
    return map;
  }, [transactions, monthKey]);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(family.inviteCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setStatusMsg(`Mã mời gia đình của bạn là: ${family.inviteCode}`);
    }
  };

  const handleSaveFamily = async (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(monthlyBudget.replace(/[^\d]/g, '')) || 0;
    await onUpdateFamily(familyName, numeric);
    setStatusMsg('Đã cập nhật thông tin và tổng ngân sách gia đình.');
    setTimeout(() => setStatusMsg(''), 3000);
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await onJoinFamily(inviteInput);
    setStatusMsg(res.message);
    if (res.ok) setInviteInput('');
  };

  const handleImportFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = async () => {
      const res = await onImportBackup(String(reader.result || ''));
      setStatusMsg(res.message);
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-stone-900 dark:text-stone-100">
          Gia đình & Ngân sách
        </h1>
        <p className="text-sm text-stone-500 dark:text-stone-400 mt-1">
          Đồng bộ dữ liệu thời gian thực giữa các thành viên, thiết lập trần ngân sách và sao lưu đám mây.
        </p>
      </div>

      {statusMsg && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 text-xs font-semibold">
          {statusMsg}
        </div>
      )}

      {/* Family Sync Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 rounded-3xl bg-white dark:bg-[#17201C] border border-stone-200/80 dark:border-stone-800 p-5 sm:p-6 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2">
                <Users className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                <span>Thành viên gia đình ({members.length})</span>
              </h2>
              <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                {isCloudMode
                  ? 'Đang đồng bộ tự động qua đám mây trên mọi thiết bị'
                  : 'Đăng nhập Google để mời vợ/chồng, bố mẹ cùng ghi chép'}
              </p>
            </div>
          </div>

          {!isCloudMode ? (
            <button
              type="button"
              onClick={() => void onSignIn()}
              className="w-full min-h-[48px] rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>Đăng nhập Google để đồng bộ gia đình</span>
            </button>
          ) : (
            <div className="rounded-2xl bg-orange-50 dark:bg-orange-500/10 border border-orange-200 dark:border-orange-500/20 p-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs text-orange-700 dark:text-orange-300 font-medium">
                  Mã mời gia đình (chia sẻ cho người thân)
                </div>
                <div className="text-2xl font-mono font-extrabold tracking-widest text-orange-600 dark:text-orange-300 mt-0.5">
                  {family.inviteCode}
                </div>
              </div>
              <button
                type="button"
                onClick={handleCopyCode}
                className="min-h-[42px] px-4 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? 'Đã chép' : 'Sao chép'}</span>
              </button>
            </div>
          )}

          <div className="divide-y divide-stone-100 dark:divide-stone-800">
            {members.map((m) => (
              <div key={m.uid} className="flex items-center gap-3 py-3">
                <div
                  className="w-10 h-10 rounded-full text-white font-bold text-sm flex items-center justify-center shrink-0"
                  style={{ backgroundColor: m.avatarColor }}
                >
                  {m.displayName.slice(0, 1).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-stone-900 dark:text-stone-100 truncate">
                    {m.displayName}
                  </div>
                  <div className="text-xs text-stone-500 dark:text-stone-400">
                    {m.role === 'owner' ? 'Chủ hộ' : 'Thành viên'}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {isCloudMode && (
            <form onSubmit={handleJoin} className="pt-3 border-t border-stone-100 dark:border-stone-800 space-y-2.5">
              <label className="block text-xs font-semibold text-stone-600 dark:text-stone-400">
                Tham gia gia đình khác bằng mã mời 6 ký tự
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={6}
                  value={inviteInput}
                  onChange={(e) => setInviteInput(e.target.value.toUpperCase())}
                  placeholder="VD: AB12CD"
                  className="flex-1 min-h-[44px] px-4 rounded-xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-sm font-mono uppercase tracking-wider text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <button
                  type="submit"
                  disabled={busyAction}
                  className="min-h-[44px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-60"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Tham gia</span>
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Workspace Settings + Backup */}
        <div className="lg:col-span-6 space-y-5">
          <form
            onSubmit={handleSaveFamily}
            className="rounded-3xl bg-white dark:bg-[#17201C] border border-stone-200/80 dark:border-stone-800 p-5 sm:p-6 space-y-4"
          >
            <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
              Cấu hình hộ gia đình
            </h2>
            <div>
              <label className="block text-xs font-semibold text-stone-600 dark:text-stone-400 mb-1.5">
                Tên gia đình
              </label>
              <input
                type="text"
                maxLength={80}
                value={familyName}
                onChange={(e) => setFamilyName(e.target.value)}
                className="w-full min-h-[46px] px-4 rounded-2xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-600 dark:text-stone-400 mb-1.5">
                Tổng ngân sách tháng (VND)
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={monthlyBudget ? new Intl.NumberFormat('vi-VN').format(Number(monthlyBudget.replace(/[^\d]/g, '')) || 0) : ''}
                onChange={(e) => setMonthlyBudget(e.target.value.replace(/[^\d]/g, ''))}
                className="w-full min-h-[46px] px-4 rounded-2xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-sm font-bold tabular-nums text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
            <button
              type="submit"
              className="w-full min-h-[46px] rounded-2xl bg-stone-900 dark:bg-orange-500 text-white text-sm font-bold hover:opacity-90 transition-opacity cursor-pointer"
            >
              Lưu thông tin gia đình
            </button>
          </form>

          <div className="rounded-3xl bg-white dark:bg-[#17201C] border border-stone-200/80 dark:border-stone-800 p-5 sm:p-6 space-y-3">
            <h2 className="text-base font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2">
              <Cloud className="w-5 h-5 text-orange-500" />
              <span>Sao lưu & Khôi phục</span>
            </h2>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              Ngoài đồng bộ đám mây tự động khi đăng nhập Google, bạn có thể tải file sao lưu JSON về máy để lưu trữ dài hạn.
            </p>
            <input
              ref={fileRef}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleImportFile(f);
                e.target.value = '';
              }}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => exportBackupJSON(family, transactions, budgets)}
                className="min-h-[44px] px-4 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Tải bản sao lưu</span>
              </button>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="min-h-[44px] px-4 rounded-xl bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-200 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>Khôi phục từ file</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Category Budgets Editor */}
      <section className="rounded-3xl bg-white dark:bg-[#17201C] border border-stone-200/80 dark:border-stone-800 p-5 sm:p-6">
        <div className="mb-4">
          <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
            Ngân sách & Ngưỡng cảnh báo từng danh mục
          </h2>
          <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
            Hệ thống sẽ hiện cảnh báo ngay trên màn hình Tổng quan và Widget khi chi tiêu đạt ngưỡng.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {budgets.map((b) => {
            const meta = CATEGORY_MAP[b.category];
            const spent = spentByCategory[b.category] || 0;
            const pct = b.limitAmount > 0 ? Math.round((spent / b.limitAmount) * 100) : 0;
            const isOver = b.limitAmount > 0 && spent > b.limitAmount;
            return (
              <BudgetEditorRow
                key={b.category}
                label={meta.label}
                category={b.category}
                tintLight={meta.tintLight}
                tintDark={meta.tintDark}
                spent={spent}
                pct={pct}
                isOver={isOver}
                limitAmount={b.limitAmount}
                alertThreshold={b.alertThreshold}
                onSave={(limit, threshold) => onUpdateBudget(b.category, limit, threshold)}
              />
            );
          })}
        </div>
      </section>
    </div>
  );
};

interface BudgetEditorRowProps {
  label: string;
  category: BudgetCategoryId;
  tintLight: string;
  tintDark: string;
  spent: number;
  pct: number;
  isOver: boolean;
  limitAmount: number;
  alertThreshold: number;
  onSave: (limit: number, threshold: number) => Promise<void>;
}

const BudgetEditorRow: React.FC<BudgetEditorRowProps> = ({
  label,
  category,
  tintLight,
  tintDark,
  spent,
  pct,
  isOver,
  limitAmount,
  alertThreshold,
  onSave,
}) => {
  const [limitVal, setLimitVal] = useState(String(limitAmount));
  const [thresholdVal, setThresholdVal] = useState(String(alertThreshold));
  const [saved, setSaved] = useState(false);

  const handleBlur = async () => {
    const nextLimit = Number(limitVal.replace(/[^\d]/g, '')) || 0;
    const nextThreshold = Math.min(100, Math.max(10, Number(thresholdVal) || 80));
    if (nextLimit !== limitAmount || nextThreshold !== alertThreshold) {
      await onSave(nextLimit, nextThreshold);
      setSaved(true);
      setTimeout(() => setSaved(false), 1500);
    }
  };

  return (
    <div className="p-4 rounded-2xl bg-stone-50 dark:bg-stone-900/50 border border-stone-200/70 dark:border-stone-800 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${tintLight} ${tintDark}`}>
            <CategoryIcon category={category} className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold text-stone-900 dark:text-stone-100 truncate">{label}</div>
            <div className={`text-xs tabular-nums ${isOver ? 'text-orange-600 dark:text-orange-400 font-semibold' : 'text-stone-500 dark:text-stone-400'}`}>
              Đã chi {formatVND(spent)} ({pct}%)
            </div>
          </div>
        </div>
        {saved && <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">Đã lưu</span>}
      </div>

      <div className="h-1.5 rounded-full bg-stone-200 dark:bg-stone-800 overflow-hidden">
        <div
          className={`h-full rounded-full ${isOver ? 'bg-orange-500' : 'bg-emerald-500'}`}
          style={{ width: `${Math.min(100, pct)}%` }}
        />
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div className="col-span-2">
          <label className="block text-[11px] text-stone-500 dark:text-stone-400 mb-1">Hạn mức tháng (VND)</label>
          <input
            type="text"
            inputMode="numeric"
            value={limitVal ? new Intl.NumberFormat('vi-VN').format(Number(limitVal.replace(/[^\d]/g, '')) || 0) : ''}
            onChange={(e) => setLimitVal(e.target.value.replace(/[^\d]/g, ''))}
            onBlur={() => void handleBlur()}
            className="w-full min-h-[38px] px-3 rounded-xl bg-white dark:bg-[#17201C] border border-stone-200 dark:border-stone-700 text-xs font-bold tabular-nums text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
        </div>
        <div>
          <label className="block text-[11px] text-stone-500 dark:text-stone-400 mb-1">Cảnh báo %</label>
          <input
            type="number"
            min={10}
            max={100}
            value={thresholdVal}
            onChange={(e) => setThresholdVal(e.target.value)}
            onBlur={() => void handleBlur()}
            className="w-full min-h-[38px] px-3 rounded-xl bg-white dark:bg-[#17201C] border border-stone-200 dark:border-stone-700 text-xs font-bold tabular-nums text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
        </div>
      </div>
    </div>
  );
};
