import React, { useEffect, useState } from 'react';
import { X, Trash2 } from 'lucide-react';
import { CATEGORY_MAP, EXPENSE_CATEGORIES } from '../constants';
import type { CategoryId, TransactionRecord, TransactionType } from '../types';
import { todayISO } from '../utils/format';
import { CategoryIcon } from './CategoryIcon';

interface TransactionModalProps {
  open: boolean;
  initialType?: TransactionType;
  editing?: TransactionRecord | null;
  onClose: () => void;
  onSave: (payload: {
    type: TransactionType;
    amount: number;
    category: CategoryId;
    title: string;
    note: string;
    date: string;
    receiptMerchant: string;
    source: 'manual' | 'ai_scan';
  }) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
}

const QUICK_AMOUNTS = [50000, 100000, 200000, 500000, 1000000];

export const TransactionModal: React.FC<TransactionModalProps> = ({
  open,
  initialType = 'expense',
  editing,
  onClose,
  onSave,
  onDelete,
}) => {
  const [type, setType] = useState<TransactionType>(initialType);
  const [amount, setAmount] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<CategoryId>('food');
  const [date, setDate] = useState(todayISO());
  const [merchant, setMerchant] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setType(editing.type);
      setAmount(String(editing.amount));
      setTitle(editing.title);
      setCategory(editing.category);
      setDate(editing.date);
      setMerchant(editing.receiptMerchant);
      setNote(editing.note);
    } else {
      setType(initialType);
      setAmount('');
      setTitle('');
      setCategory(initialType === 'income' ? 'salary' : 'food');
      setDate(todayISO());
      setMerchant('');
      setNote('');
    }
    setError('');
  }, [open, editing, initialType]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(amount.replace(/[^\d]/g, ''));
    if (!numeric || numeric <= 0) {
      setError('Vui lòng nhập số tiền lớn hơn 0.');
      return;
    }
    if (!title.trim()) {
      setError('Vui lòng nhập tên khoản chi tiêu hoặc thu nhập.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSave({
        type,
        amount: numeric,
        category: type === 'income' ? 'salary' : category,
        title: title.trim(),
        note: note.trim(),
        date,
        receiptMerchant: merchant.trim(),
        source: editing?.source ?? 'manual',
      });
      onClose();
    } catch {
      setError('Không thể lưu giao dịch. Vui lòng thử lại.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!editing || !onDelete) return;
    setSaving(true);
    try {
      await onDelete(editing.id);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#17201C] border border-stone-200 dark:border-stone-800 p-5 sm:p-6 animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1.5 bg-stone-300 dark:bg-stone-700 rounded-full mx-auto mb-4 sm:hidden" />

        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-stone-900 dark:text-stone-100">
            {editing ? 'Chỉnh sửa giao dịch' : 'Thêm giao dịch mới'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-xl flex items-center justify-center text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-stone-100 dark:bg-stone-800/80">
            <button
              type="button"
              onClick={() => {
                setType('expense');
                if (category === 'salary') setCategory('food');
              }}
              className={`min-h-[42px] rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                type === 'expense'
                  ? 'bg-orange-500 text-white shadow-sm'
                  : 'text-stone-600 dark:text-stone-300'
              }`}
            >
              Chi tiêu
            </button>
            <button
              type="button"
              onClick={() => {
                setType('income');
                setCategory('salary');
              }}
              className={`min-h-[42px] rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                type === 'income'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-stone-600 dark:text-stone-300'
              }`}
            >
              Thu nhập
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-600 dark:text-stone-400 mb-1.5">
              Số tiền (VND)
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={amount ? new Intl.NumberFormat('vi-VN').format(Number(amount.replace(/[^\d]/g, '')) || 0) : ''}
              onChange={(e) => setAmount(e.target.value.replace(/[^\d]/g, ''))}
              placeholder="Ví dụ: 150.000"
              className="w-full h-14 px-4 rounded-2xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-2xl font-bold tabular-nums text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
              autoFocus
            />
            <div className="flex flex-wrap gap-1.5 mt-2">
              {QUICK_AMOUNTS.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setAmount(String(val))}
                  className="px-2.5 py-1 rounded-lg bg-stone-100 dark:bg-stone-800 hover:bg-orange-100 dark:hover:bg-orange-500/20 text-xs font-medium text-stone-700 dark:text-stone-300 cursor-pointer tabular-nums"
                >
                  {new Intl.NumberFormat('vi-VN').format(val)}đ
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-600 dark:text-stone-400 mb-1.5">
              Nội dung giao dịch
            </label>
            <input
              type="text"
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={type === 'income' ? 'Ví dụ: Lương tháng, thưởng dự án...' : 'Ví dụ: Đi chợ sáng, ăn trưa cả nhà...'}
              className="w-full min-h-[46px] px-4 rounded-2xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>

          {type === 'expense' && (
            <div>
              <label className="block text-xs font-semibold text-stone-600 dark:text-stone-400 mb-2">
                Danh mục
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {EXPENSE_CATEGORIES.map((catId) => {
                  const meta = CATEGORY_MAP[catId];
                  const active = category === catId;
                  return (
                    <button
                      key={catId}
                      type="button"
                      onClick={() => setCategory(catId)}
                      className={`flex items-center gap-2 min-h-[44px] px-3 py-2 rounded-xl border text-left text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'border-orange-500 bg-orange-50 text-orange-700 dark:bg-orange-500/20 dark:text-orange-200'
                          : 'border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300'
                      }`}
                    >
                      <CategoryIcon category={catId} className="w-4 h-4 shrink-0" />
                      <span className="truncate">{meta.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-stone-600 dark:text-stone-400 mb-1.5">
                Ngày giao dịch
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full min-h-[46px] px-4 rounded-2xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-600 dark:text-stone-400 mb-1.5">
                Cửa hàng / Nơi chi (tùy chọn)
              </label>
              <input
                type="text"
                maxLength={120}
                value={merchant}
                onChange={(e) => setMerchant(e.target.value)}
                placeholder="WinMart, Coopmart..."
                className="w-full min-h-[46px] px-4 rounded-2xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-600 dark:text-stone-400 mb-1.5">
              Ghi chú (tùy chọn)
            </label>
            <textarea
              rows={2}
              maxLength={400}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Thêm thông tin chi tiết..."
              className="w-full px-4 py-3 rounded-2xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none"
            />
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-orange-50 dark:bg-orange-500/15 text-orange-700 dark:text-orange-300 text-xs font-medium">
              {error}
            </div>
          )}

          <div className="flex items-center gap-2 pt-2">
            {editing && onDelete && (
              <button
                type="button"
                onClick={handleDelete}
                disabled={saving}
                className="min-h-[48px] px-4 rounded-2xl border border-red-200 dark:border-red-500/30 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 flex items-center justify-center gap-1.5 text-sm font-semibold cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="w-4 h-4" />
                <span>Xóa</span>
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className={`flex-1 min-h-[48px] rounded-2xl text-white text-sm font-bold transition-opacity cursor-pointer disabled:opacity-60 ${
                type === 'income' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-orange-500 hover:bg-orange-600'
              }`}
            >
              {saving ? 'Đang lưu...' : editing ? 'Cập nhật giao dịch' : 'Lưu giao dịch'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
