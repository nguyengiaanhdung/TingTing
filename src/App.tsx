import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Camera,
  Home,
  Lock,
  Moon,
  Settings,
  Sun,
  Users,
  WifiOff,
} from 'lucide-react';
import { TING_TING_ICON_SRC } from './constants';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FamilyBudgetsView } from './components/FamilyBudgetsView';
import { LockScreen } from './components/LockScreen';
import { OverviewView } from './components/OverviewView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ReportsView } from './components/ReportsView';
import { ScanReceiptView } from './components/ScanReceiptView';
import { SettingsView } from './components/SettingsView';
import { TransactionModal } from './components/TransactionModal';
import { useFamilyStore } from './hooks/useFamilyStore';
import { useOnlineStatus } from './hooks/usePWAInstall';
import type { NavTab, OverviewBgConfig, SecuritySettings, TransactionRecord, TransactionType } from './types';
import { loadOverviewBg, saveOverviewBg } from './utils/background';
import { loadSecuritySettings, saveSecuritySettings } from './utils/security';

const NAV_ITEMS: { id: NavTab; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'overview', label: 'Tổng quan', icon: Home },
  { id: 'scan', label: 'Quét AI', icon: Camera },
  { id: 'reports', label: 'Báo cáo', icon: BarChart3 },
  { id: 'family', label: 'Gia đình', icon: Users },
  { id: 'settings', label: 'Cài đặt', icon: Settings },
];

function TingTingApp() {
  const store = useFamilyStore();
  const isOnline = useOnlineStatus();

  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('tingting_theme') === 'dark';
    } catch {
      return false;
    }
  });

  const [security, setSecurity] = useState<SecuritySettings>(() => loadSecuritySettings());
  const [overviewBg, setOverviewBg] = useState<OverviewBgConfig>(() => loadOverviewBg());
  const [locked, setLocked] = useState<boolean>(() => {
    const s = loadSecuritySettings();
    return s.pinEnabled && Boolean(s.pinHash);
  });

  const [txModalOpen, setTxModalOpen] = useState(false);
  const [txInitialType, setTxInitialType] = useState<TransactionType>('expense');
  const [editingTx, setEditingTx] = useState<TransactionRecord | null>(null);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem('tingting_theme', darkMode ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [darkMode]);

  const handleUpdateSecurity = (next: SecuritySettings) => {
    setSecurity(next);
    saveSecuritySettings(next);
  };

  const handleChangeOverviewBg = (next: OverviewBgConfig) => {
    const saved = saveOverviewBg(next);
    if (saved.ok) {
      setOverviewBg(next);
    }
    return saved;
  };

  const openAddModal = (type: TransactionType) => {
    setEditingTx(null);
    setTxInitialType(type);
    setTxModalOpen(true);
  };

  const openEditModal = (tx: TransactionRecord) => {
    setEditingTx(tx);
    setTxInitialType(tx.type);
    setTxModalOpen(true);
  };

  if (locked && security.pinEnabled && security.pinHash) {
    return <LockScreen security={security} onUnlock={() => setLocked(false)} />;
  }

  return (
    <div className="min-h-screen bg-[#F6F7F5] dark:bg-[#0D1310] text-stone-900 dark:text-stone-100 flex flex-col">
      {/* Top Bar — 3 clean zones on desktop, compact 56px on mobile */}
      <header className="sticky top-0 z-30 h-14 bg-white/90 dark:bg-[#121A16]/90 backdrop-blur-md border-b border-stone-200/80 dark:border-stone-800/80">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-6">
          {/* Zone 1: Single-line Brand */}
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className="flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <img
              src={TING_TING_ICON_SRC}
              alt="Ting Ting"
              referrerPolicy="no-referrer"
              className="w-7 h-7 rounded-lg object-cover bg-white border border-stone-200 dark:border-stone-700"
            />
            <span className="text-base font-extrabold tracking-tight text-stone-900 dark:text-stone-100">
              Ting <span className="text-orange-500">Ting</span>
            </span>
          </button>

          {/* Zone 2: 5 single-line nav links on desktop */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                    active
                      ? 'border-orange-500 text-orange-600 dark:text-orange-400'
                      : 'border-transparent text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action / mobile install */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="md:hidden flex items-center gap-1">
              {security.pinEnabled && (
                <button
                  type="button"
                  onClick={() => setLocked(true)}
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
                  aria-label="Khóa ứng dụng"
                >
                  <Lock className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setDarkMode((d) => !d)}
                className="w-10 h-10 rounded-xl flex items-center justify-center text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
                aria-label="Đổi chế độ sáng tối"
              >
                {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
            <PWAInstallButton variant="compact" />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-24 md:pb-12">
        {!isOnline && (
          <div className="mb-4 flex items-center gap-2 rounded-2xl bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 px-4 py-2.5 text-xs font-semibold text-amber-800 dark:text-amber-200">
            <WifiOff className="w-4 h-4 shrink-0" />
            <span>Đang ngoại tuyến — Ting Ting vẫn hiển thị dữ liệu đã lưu trên thiết bị.</span>
          </div>
        )}

        {store.syncError && (
          <div className="mb-4 rounded-2xl bg-orange-50 dark:bg-orange-500/15 border border-orange-200 dark:border-orange-500/30 px-4 py-2.5 text-xs font-semibold text-orange-800 dark:text-orange-200">
            {store.syncError}
          </div>
        )}

        {activeTab === 'overview' && (
          <OverviewView
            family={store.family}
            transactions={store.transactions}
            budgets={store.budgets}
            overviewBg={overviewBg}
            isCloudMode={store.isCloudMode}
            syncState={store.syncState}
            onOpenAdd={openAddModal}
            onEditTransaction={openEditModal}
            onNavigate={setActiveTab}
            onSeedSample={store.seedSampleRecords}
            onSignIn={store.signInGoogle}
          />
        )}

        {activeTab === 'scan' && (
          <ScanReceiptView
            onSaveScanned={async (payload) => {
              await store.addTransaction(payload);
            }}
            onDone={() => setActiveTab('overview')}
          />
        )}

        {activeTab === 'reports' && (
          <ReportsView
            family={store.family}
            transactions={store.transactions}
            budgets={store.budgets}
            darkMode={darkMode}
          />
        )}

        {activeTab === 'family' && (
          <FamilyBudgetsView
            family={store.family}
            members={store.members}
            budgets={store.budgets}
            transactions={store.transactions}
            isCloudMode={store.isCloudMode}
            busyAction={store.busyAction}
            onSignIn={store.signInGoogle}
            onUpdateFamily={store.updateFamilyInfo}
            onUpdateBudget={store.updateBudget}
            onJoinFamily={store.joinFamilyByCode}
            onImportBackup={store.importBackupJSON}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            user={store.user}
            family={store.family}
            transactions={store.transactions}
            budgets={store.budgets}
            darkMode={darkMode}
            overviewBg={overviewBg}
            security={security}
            onToggleDark={() => setDarkMode((d) => !d)}
            onChangeOverviewBg={handleChangeOverviewBg}
            onUpdateSecurity={handleUpdateSecurity}
            onLockNow={() => setLocked(true)}
            onSignIn={store.signInGoogle}
            onSignOut={store.signOutGoogle}
          />
        )}
      </main>

      {/* Quiet Desktop Footer */}
      <footer className="hidden md:block border-t border-stone-200/70 dark:border-stone-800/80 py-5">
        <div className="max-w-6xl mx-auto px-6 flex items-center justify-between text-xs text-stone-500 dark:text-stone-400">
          <span>Ting Ting — Quản lý chi tiêu gia đình thông minh</span>
          <span>Phát triển bởi EmMay JSC</span>
        </div>
      </footer>

      {/* Mobile Fixed Bottom Tab Bar */}
      <nav
        aria-label="Điều hướng chính"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#121A16]/95 backdrop-blur-md border-t border-stone-200/80 dark:border-stone-800/80 pb-safe"
      >
        <div className="grid grid-cols-5 h-16 items-center">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const isScan = item.id === 'scan';
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                  isScan
                    ? 'text-orange-500'
                    : active
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-stone-500 dark:text-stone-400'
                }`}
              >
                {isScan ? (
                  <div className="w-9 h-9 rounded-2xl bg-orange-500 text-white flex items-center justify-center shadow-sm">
                    <Icon className="w-5 h-5" />
                  </div>
                ) : (
                  <Icon className="w-5 h-5" />
                )}
                {!isScan && (
                  <span className="text-[10px] font-semibold tracking-tight whitespace-nowrap">
                    {item.label}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Add / Edit Transaction Modal */}
      <TransactionModal
        open={txModalOpen}
        initialType={txInitialType}
        editing={editingTx}
        onClose={() => setTxModalOpen(false)}
        onSave={async (payload) => {
          if (editingTx) {
            await store.updateTransaction(editingTx.id, payload);
          } else {
            await store.addTransaction(payload);
          }
        }}
        onDelete={async (id) => {
          await store.deleteTransaction(id);
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <TingTingApp />
    </ErrorBoundary>
  );
}
