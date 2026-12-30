import React, { useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Lock,
  LogIn,
  LogOut,
  Moon,
  ScanFace,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { TING_TING_ICON_SRC } from '../constants';
import type { BudgetLimit, CategoryId, FamilyWorkspace, OverviewBgConfig, SecuritySettings, TransactionRecord } from '../types';
import { currentMonthKey, todayISO } from '../utils/format';
import { hashPin, registerBiometric } from '../utils/security';
import { HomeWidgetPreview } from './HomeWidgetPreview';
import { OverviewBackgroundPicker } from './OverviewBackgroundPicker';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  user: User | null;
  family: FamilyWorkspace;
  transactions: TransactionRecord[];
  budgets: BudgetLimit[];
  darkMode: boolean;
  overviewBg: OverviewBgConfig;
  security: SecuritySettings;
  onToggleDark: () => void;
  onChangeOverviewBg: (next: OverviewBgConfig) => { ok: boolean; error?: string };
  onUpdateSecurity: (next: SecuritySettings) => void;
  onLockNow: () => void;
  onSignIn: () => Promise<{ ok: boolean; message?: string }>;
  onSignOut: () => Promise<void>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  user,
  family,
  transactions,
  budgets,
  darkMode,
  overviewBg,
  security,
  onToggleDark,
  onChangeOverviewBg,
  onUpdateSecurity,
  onLockNow,
  onSignIn,
  onSignOut,
}) => {
  const [pinDraft, setPinDraft] = useState('');
  const [pinLength, setPinLength] = useState<4 | 6>(security.pinLength);
  const [widgetDarkPreview, setWidgetDarkPreview] = useState(darkMode);
  const [feedback, setFeedback] = useState('');
  const [showPinForm, setShowPinForm] = useState(false);

  const monthKey = currentMonthKey();
  const today = todayISO();

  const widgetStats = useMemo(() => {
    let monthSpent = 0;
    let monthIncome = 0;
    let todaySpent = 0;
    const cats: Partial<Record<CategoryId, number>> = {};

    for (const tx of transactions) {
      if (tx.date.startsWith(monthKey)) {
        if (tx.type === 'income') monthIncome += tx.amount;
        else {
          monthSpent += tx.amount;
          cats[tx.category] = (cats[tx.category] || 0) + tx.amount;
        }
      }
      if (tx.date === today && tx.type === 'expense') todaySpent += tx.amount;
    }

    let topCategory: { category: CategoryId; amount: number } | null = null;
    for (const [k, v] of Object.entries(cats)) {
      if (!topCategory || (v ?? 0) > topCategory.amount) {
        topCategory = { category: k as CategoryId, amount: v ?? 0 };
      }
    }

    const alertCount = budgets.filter((b) => {
      const s = cats[b.category] || 0;
      return b.limitAmount > 0 && Math.round((s / b.limitAmount) * 100) >= b.alertThreshold;
    }).length;

    return { monthSpent, monthIncome, todaySpent, topCategory, alertCount };
  }, [transactions, budgets, monthKey, today]);

  const handleSavePin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = pinDraft.replace(/\D/g, '');
    if (cleaned.length !== pinLength) {
      setFeedback(`Vui lòng nhập đúng ${pinLength} chữ số cho mã PIN.`);
      return;
    }
    const pinHash = await hashPin(cleaned);
    onUpdateSecurity({
      ...security,
      pinEnabled: true,
      pinHash,
      pinLength,
    });
    setPinDraft('');
    setShowPinForm(false);
    setFeedback('Đã bật khóa bảo vệ bằng mã PIN thành công.');
    setTimeout(() => setFeedback(''), 3500);
  };

  const handleDisablePin = () => {
    onUpdateSecurity({
      ...security,
      pinEnabled: false,
      pinHash: '',
      biometricEnabled: false,
      biometricCredentialId: '',
    });
    setFeedback('Đã tắt khóa bảo vệ ứng dụng.');
    setTimeout(() => setFeedback(''), 3000);
  };

  const handleToggleBiometric = async () => {
    if (security.biometricEnabled) {
      onUpdateSecurity({ ...security, biometricEnabled: false, biometricCredentialId: '' });
      setFeedback('Đã tắt đăng nhập bằng Face ID / Vân tay.');
      return;
    }
    if (!security.pinEnabled) {
      setFeedback('Vui lòng đặt mã PIN dự phòng trước khi bật Face ID / Vân tay.');
      setShowPinForm(true);
      return;
    }
    const res = await registerBiometric(user?.email || user?.displayName || family.name);
    if (res.ok && res.credentialId) {
      onUpdateSecurity({
        ...security,
        biometricEnabled: true,
        biometricCredentialId: res.credentialId,
      });
      setFeedback('Đã kích hoạt xác thực Face ID / Vân tay thành công.');
    } else {
      setFeedback(res.message || 'Không thể bật Face ID / Vân tay trên thiết bị này.');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-stone-900 dark:text-stone-100">
          Cài đặt & Bảo mật
        </h1>
        <p className="text-sm text-stone-500 dark:text-stone-400 mt-1">
          Tùy chỉnh giao diện tối, mật khẩu bảo vệ, Face ID, widget màn hình chính và cài đặt lên iPhone.
        </p>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 text-xs font-semibold">
          {feedback}
        </div>
      )}

      {/* iPhone Install */}
      <PWAInstallButton variant="card" />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Account & Appearance */}
        <div className="lg:col-span-6 space-y-5">
          <div className="rounded-3xl bg-white dark:bg-[#17201C] border border-stone-200/80 dark:border-stone-800 p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
              Tài khoản đồng bộ đám mây
            </h2>
            {user ? (
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-bold text-stone-900 dark:text-stone-100 truncate">
                    {user.displayName || 'Thành viên Ting Ting'}
                  </div>
                  <div className="text-xs text-stone-500 dark:text-stone-400 truncate">
                    {user.email}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void onSignOut()}
                  className="min-h-[40px] px-3.5 rounded-xl border border-stone-200 dark:border-stone-700 text-xs font-semibold text-stone-700 dark:text-stone-300 flex items-center gap-1.5 hover:bg-stone-50 dark:hover:bg-stone-800 cursor-pointer shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Đăng xuất</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  Hiện bạn đang lưu dữ liệu cục bộ trên thiết bị này. Đăng nhập Google để tự động đồng bộ đa thiết bị và gia đình.
                </p>
                <button
                  type="button"
                  onClick={() => void onSignIn()}
                  className="w-full min-h-[46px] rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Đăng nhập bằng Google</span>
                </button>
              </div>
            )}
          </div>

          <div className="rounded-3xl bg-white dark:bg-[#17201C] border border-stone-200/80 dark:border-stone-800 p-5 sm:p-6">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-orange-50 dark:bg-orange-500/15 text-orange-500 flex items-center justify-center shrink-0">
                  {darkMode ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
                </div>
                <div>
                  <div className="text-sm font-bold text-stone-900 dark:text-stone-100">Chế độ tối (Dark Mode)</div>
                  <div className="text-xs text-stone-500 dark:text-stone-400">Dịu mắt khi ghi chép chi tiêu buổi tối</div>
                </div>
              </div>
              <button
                type="button"
                onClick={onToggleDark}
                className={`relative w-12 h-7 rounded-full transition-colors cursor-pointer shrink-0 ${
                  darkMode ? 'bg-emerald-500' : 'bg-stone-300'
                }`}
                aria-label="Chuyển đổi chế độ sáng tối"
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    darkMode ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>

        {/* Security & Biometrics */}
        <div className="lg:col-span-6 rounded-3xl bg-white dark:bg-[#17201C] border border-stone-200/80 dark:border-stone-800 p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
              Mật khẩu & Face ID / Vân tay
            </h2>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-stone-50 dark:bg-stone-900/50">
              <div>
                <div className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                  Khóa ứng dụng bằng mã PIN
                </div>
                <div className="text-xs text-stone-500 dark:text-stone-400">
                  {security.pinEnabled ? `Đang bật (PIN ${security.pinLength} số)` : 'Đang tắt'}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {security.pinEnabled && (
                  <button
                    type="button"
                    onClick={onLockNow}
                    className="min-h-[38px] px-3 rounded-xl bg-stone-200 dark:bg-stone-700 text-stone-800 dark:text-stone-100 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>Khóa ngay</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => (security.pinEnabled ? handleDisablePin() : setShowPinForm((v) => !v))}
                  className={`min-h-[38px] px-3 rounded-xl text-xs font-bold cursor-pointer ${
                    security.pinEnabled
                      ? 'bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300'
                      : 'bg-emerald-600 text-white'
                  }`}
                >
                  {security.pinEnabled ? 'Tắt' : 'Thiết lập'}
                </button>
              </div>
            </div>

            {showPinForm && (
              <form onSubmit={handleSavePin} className="p-4 rounded-2xl border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/50 dark:bg-emerald-500/10 space-y-3">
                <div className="flex items-center gap-2">
                  {([4, 6] as const).map((len) => (
                    <button
                      key={len}
                      type="button"
                      onClick={() => {
                        setPinLength(len);
                        setPinDraft('');
                      }}
                      className={`min-h-[34px] px-3 rounded-lg text-xs font-bold cursor-pointer ${
                        pinLength === len
                          ? 'bg-emerald-600 text-white'
                          : 'bg-white dark:bg-stone-800 text-stone-700 dark:text-stone-300'
                      }`}
                    >
                      {len} số
                    </button>
                  ))}
                </div>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={pinLength}
                  value={pinDraft}
                  onChange={(e) => setPinDraft(e.target.value.replace(/\D/g, '').slice(0, pinLength))}
                  placeholder={`Nhập ${pinLength} chữ số bí mật`}
                  className="w-full min-h-[44px] px-4 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-center text-lg font-mono tracking-[0.4em] text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <button
                  type="submit"
                  className="w-full min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                >
                  Lưu mã PIN bảo vệ
                </button>
              </form>
            )}

            <div className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-stone-50 dark:bg-stone-900/50">
              <div className="flex items-center gap-2.5">
                <ScanFace className="w-5 h-5 text-orange-500 shrink-0" />
                <div>
                  <div className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                    Face ID / Vân tay
                  </div>
                  <div className="text-xs text-stone-500 dark:text-stone-400">
                    {security.biometricEnabled ? 'Đã kích hoạt trên thiết bị này' : 'Mở khóa nhanh bằng sinh trắc học (WebAuthn)'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void handleToggleBiometric()}
                className={`min-h-[38px] px-3.5 rounded-xl text-xs font-bold cursor-pointer shrink-0 ${
                  security.biometricEnabled
                    ? 'bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300'
                    : 'bg-stone-900 dark:bg-orange-500 text-white'
                }`}
              >
                {security.biometricEnabled ? 'Tắt' : 'Bật'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Overview Background Customizer */}
      <OverviewBackgroundPicker
        value={overviewBg}
        familyName={family.name}
        balancePreview={widgetStats.monthIncome - widgetStats.monthSpent}
        onChange={onChangeOverviewBg}
      />

      {/* Widget Configurator */}
      <section className="rounded-3xl bg-white dark:bg-[#17201C] border border-stone-200/80 dark:border-stone-800 p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
              Xem trước Widget màn hình chính iPhone
            </h2>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
              Dữ liệu cập nhật trực tiếp từ sổ chi tiêu gia đình. Có thể ghim biểu tượng nhanh ra màn hình chính iPhone qua Safari.
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-xl bg-stone-100 dark:bg-stone-800">
            <button
              type="button"
              onClick={() => setWidgetDarkPreview(false)}
              className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                !widgetDarkPreview ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-500'
              }`}
            >
              Sáng
            </button>
            <button
              type="button"
              onClick={() => setWidgetDarkPreview(true)}
              className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                widgetDarkPreview ? 'bg-stone-900 text-white shadow-sm' : 'text-stone-500'
              }`}
            >
              Tối
            </button>
          </div>
        </div>

        <HomeWidgetPreview
          familyName={family.name}
          monthSpent={widgetStats.monthSpent}
          monthIncome={widgetStats.monthIncome}
          monthBudget={family.monthlyBudget}
          todaySpent={widgetStats.todaySpent}
          topCategory={widgetStats.topCategory}
          alertCount={widgetStats.alertCount}
          darkSurface={widgetDarkPreview}
        />
      </section>

      {/* Brand Footer Card */}
      <div className="rounded-3xl bg-white dark:bg-[#17201C] border border-stone-200/80 dark:border-stone-800 p-5 flex items-center gap-4">
        <img
          src={TING_TING_ICON_SRC}
          alt="Ting Ting"
          referrerPolicy="no-referrer"
          className="w-12 h-12 rounded-2xl object-cover bg-white border border-stone-200 dark:border-stone-700 shrink-0"
        />
        <div>
          <div className="text-sm font-bold text-stone-900 dark:text-stone-100">
            Ting Ting · Chi Tiêu Gia Đình
          </div>
          <div className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
            Phát triển bởi EmMay JSC · Thiết kế tối ưu cho iPhone (PWA) và mọi lứa tuổi.
          </div>
        </div>
      </div>
    </div>
  );
};
