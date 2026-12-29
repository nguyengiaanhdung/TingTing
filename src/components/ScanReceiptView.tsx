import React, { useRef, useState } from 'react';
import { Camera, CheckCircle2, Image as ImageIcon, Loader2, RefreshCw, AlertCircle } from 'lucide-react';
import { CATEGORY_MAP, EXPENSE_CATEGORIES } from '../constants';
import type { CategoryId, ScannedReceipt } from '../types';
import { formatVND, todayISO } from '../utils/format';
import { CategoryIcon } from './CategoryIcon';

interface ScanReceiptViewProps {
  onSaveScanned: (payload: {
    type: 'expense';
    amount: number;
    category: CategoryId;
    title: string;
    note: string;
    date: string;
    receiptMerchant: string;
    source: 'ai_scan';
  }) => Promise<void>;
  onDone: () => void;
}

export const ScanReceiptView: React.FC<ScanReceiptViewProps> = ({ onSaveScanned, onDone }) => {
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [previewUrl, setPreviewUrl] = useState('');
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<ScannedReceipt | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  // Editable form values synced with AI output
  const [title, setTitle] = useState('');
  const [merchant, setMerchant] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayISO());
  const [category, setCategory] = useState<CategoryId>('groceries');
  const [note, setNote] = useState('');

  const handleFile = async (file: File) => {
    setError('');
    setSavedSuccess(false);
    setResult(null);

    if (!file.type.startsWith('image/')) {
      setError('Vui lòng chọn tệp hình ảnh (JPG, PNG, WebP hoặc HEIC).');
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || '');
      setPreviewUrl(dataUrl);
      setScanning(true);

      try {
        const res = await fetch('/api/scan-receipt', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageBase64: dataUrl,
            mimeType: file.type || 'image/jpeg',
          }),
        });
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.error || 'Không thể quét hóa đơn.');
        }

        const scanned = json as ScannedReceipt;
        setResult(scanned);
        setTitle(scanned.title || scanned.merchant || 'Hóa đơn quét AI');
        setMerchant(scanned.merchant || '');
        setAmount(scanned.amount > 0 ? String(scanned.amount) : '');
        setDate(scanned.date || todayISO());
        setCategory(scanned.category === 'salary' ? 'other' : scanned.category);
        setNote(scanned.note || '');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Lỗi khi phân tích ảnh hóa đơn.');
      } finally {
        setScanning(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(amount.replace(/[^\d]/g, ''));
    if (!numeric || numeric <= 0) {
      setError('Vui lòng kiểm tra lại tổng tiền hóa đơn (phải lớn hơn 0).');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSaveScanned({
        type: 'expense',
        amount: numeric,
        category,
        title: title.trim() || merchant.trim() || 'Hóa đơn quét AI',
        note: note.trim(),
        date,
        receiptMerchant: merchant.trim(),
        source: 'ai_scan',
      });
      setSavedSuccess(true);
      setTimeout(() => {
        onDone();
      }, 900);
    } catch {
      setError('Không thể lưu khoản chi. Vui lòng thử lại.');
    } finally {
      setSaving(false);
    }
  };

  const reset = () => {
    setPreviewUrl('');
    setResult(null);
    setError('');
    setSavedSuccess(false);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-stone-900 dark:text-stone-100">
            Quét hóa đơn AI
          </h1>
          <p className="text-sm text-stone-500 dark:text-stone-400 mt-1">
            Chụp hoặc tải ảnh biên lai siêu thị, ăn uống, điện nước để AI tự động đọc tổng tiền và phân loại.
          </p>
        </div>
        {previewUrl && (
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl border border-stone-200 dark:border-stone-700 text-xs font-semibold text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 self-start cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Quét hóa đơn khác</span>
          </button>
        )}
      </div>

      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handleFile(f);
          e.target.value = '';
        }}
      />
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handleFile(f);
          e.target.value = '';
        }}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Upload / Preview Panel */}
        <div className="lg:col-span-5 rounded-3xl bg-white dark:bg-[#17201C] border border-stone-200/80 dark:border-stone-800 p-5 sm:p-6">
          {!previewUrl ? (
            <div className="text-center py-8 px-3">
              <div className="w-16 h-16 rounded-3xl bg-orange-50 dark:bg-orange-500/15 text-orange-500 flex items-center justify-center mx-auto mb-4">
                <Camera className="w-8 h-8" />
              </div>
              <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
                Chọn ảnh hóa đơn để bắt đầu
              </h2>
              <p className="text-xs text-stone-500 dark:text-stone-400 mt-1.5 max-w-xs mx-auto leading-relaxed">
                Giữ hóa đơn phẳng, đủ sáng và rõ dòng tổng tiền. Hỗ trợ hóa đơn giấy Việt Nam và biên lai chuyển khoản.
              </p>

              <div className="mt-6 space-y-2.5">
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="w-full min-h-[50px] rounded-2xl bg-orange-500 hover:bg-orange-600 text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Camera className="w-5 h-5" />
                  <span>Mở camera chụp hóa đơn</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full min-h-[50px] rounded-2xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <ImageIcon className="w-5 h-5" />
                  <span>Tải ảnh từ thư viện iPhone</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="relative rounded-2xl overflow-hidden bg-stone-100 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 max-h-[420px] flex items-center justify-center">
                <img
                  src={previewUrl}
                  alt="Ảnh hóa đơn"
                  className="w-full max-h-[420px] object-contain"
                />
                {scanning && (
                  <div className="absolute inset-0 bg-black/55 backdrop-blur-sm flex flex-col items-center justify-center text-white p-4 text-center">
                    <Loader2 className="w-9 h-9 animate-spin text-orange-400 mb-3" />
                    <div className="text-sm font-bold">AI đang đọc hóa đơn...</div>
                    <div className="text-xs text-white/80 mt-1">Đang trích xuất tổng tiền, ngày và danh mục</div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="min-h-[44px] rounded-xl bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-200 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  <span>Chụp lại</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[44px] rounded-xl bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-200 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ImageIcon className="w-4 h-4" />
                  <span>Đổi ảnh</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Result & Confirmation Form */}
        <div className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#17201C] border border-stone-200/80 dark:border-stone-800 p-5 sm:p-6">
          <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
            Thông tin trích xuất
          </h2>

          {error && (
            <div className="mt-4 flex items-start gap-2.5 p-3.5 rounded-2xl bg-orange-50 dark:bg-orange-500/15 text-orange-800 dark:text-orange-200 text-xs font-medium">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {savedSuccess && (
            <div className="mt-4 flex items-center gap-2.5 p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 text-sm font-semibold">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>Đã lưu hóa đơn vào sổ chi tiêu gia đình!</span>
            </div>
          )}

          {!result && !scanning ? (
            <div className="py-12 text-center text-sm text-stone-500 dark:text-stone-400">
              Kết quả nhận diện hóa đơn bằng AI sẽ hiển thị tại đây để bạn kiểm tra và lưu chỉ với một chạm.
            </div>
          ) : (
            <form onSubmit={handleSave} className="mt-4 space-y-4">
              {result && (
                <div className="text-xs text-stone-500 dark:text-stone-400 pb-2 border-b border-stone-100 dark:border-stone-800">
                  Độ tin cậy nhận diện:{' '}
                  <strong className="text-stone-900 dark:text-stone-100">
                    {result.confidence === 'high' ? 'Cao' : result.confidence === 'medium' ? 'Trung bình' : 'Thấp (vui lòng kiểm tra kỹ)'}
                  </strong>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-600 dark:text-stone-400 mb-1.5">
                    Tổng tiền (VND)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={amount ? new Intl.NumberFormat('vi-VN').format(Number(amount.replace(/[^\d]/g, '')) || 0) : ''}
                    onChange={(e) => setAmount(e.target.value.replace(/[^\d]/g, ''))}
                    placeholder="0"
                    className="w-full min-h-[48px] px-4 rounded-2xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-lg font-extrabold tabular-nums text-orange-600 dark:text-orange-400 focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-600 dark:text-stone-400 mb-1.5">
                    Ngày trên hóa đơn
                  </label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full min-h-[48px] px-4 rounded-2xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-600 dark:text-stone-400 mb-1.5">
                    Nội dung chi tiêu
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full min-h-[46px] px-4 rounded-2xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-600 dark:text-stone-400 mb-1.5">
                    Cửa hàng / Nhà cung cấp
                  </label>
                  <input
                    type="text"
                    value={merchant}
                    onChange={(e) => setMerchant(e.target.value)}
                    className="w-full min-h-[46px] px-4 rounded-2xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-600 dark:text-stone-400 mb-2">
                  Danh mục gợi ý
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
                        className={`flex items-center gap-2 min-h-[42px] px-3 rounded-xl border text-xs font-semibold cursor-pointer ${
                          active
                            ? 'border-orange-500 bg-orange-50 text-orange-700 dark:bg-orange-500/20 dark:text-orange-200'
                            : 'border-stone-200 dark:border-stone-800 text-stone-700 dark:text-stone-300'
                        }`}
                      >
                        <CategoryIcon category={catId} className="w-4 h-4 shrink-0" />
                        <span className="truncate">{meta.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {result && result.items.length > 0 && (
                <div className="rounded-2xl bg-stone-50 dark:bg-stone-900/60 p-4 border border-stone-100 dark:border-stone-800">
                  <div className="text-xs font-bold text-stone-700 dark:text-stone-300 mb-2">
                    Các món trên hóa đơn ({result.items.length})
                  </div>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto">
                    {result.items.map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between text-xs gap-2">
                        <span className="text-stone-700 dark:text-stone-300 truncate">{item.name}</span>
                        <span className="font-semibold tabular-nums text-stone-900 dark:text-stone-100 shrink-0">
                          {item.price > 0 ? formatVND(item.price) : '-'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-stone-600 dark:text-stone-400 mb-1.5">
                  Ghi chú
                </label>
                <textarea
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-2xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={saving || scanning}
                className="w-full min-h-[50px] rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold transition-colors cursor-pointer disabled:opacity-60"
              >
                {saving ? 'Đang lưu...' : 'Lưu vào sổ chi tiêu gia đình'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
