import React, { useState } from 'react';
import { Download, Share, PlusSquare, X, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'compact' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    if (variant === 'card') {
      return (
        <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 p-4 text-sm text-emerald-800 dark:text-emerald-200">
          Ting Ting đã được cài đặt trên màn hình chính thiết bị của bạn.
        </div>
      );
    }
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      {variant === 'compact' ? (
        <button
          type="button"
          onClick={handleClick}
          className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>{isIOS ? 'Cài iPhone' : 'Cài ứng dụng'}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className="w-full flex items-center justify-between gap-3 p-4 rounded-2xl bg-orange-500 hover:bg-orange-600 text-white transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3 text-left">
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold">Cài Ting Ting lên màn hình chính iPhone</div>
              <div className="text-xs text-white/85">Dùng toàn màn hình như ứng dụng gốc, mở siêu nhanh</div>
            </div>
          </div>
          <Download className="w-5 h-5 shrink-0" />
        </button>
      )}

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-0 sm:p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#17201C] border border-stone-200 dark:border-stone-800 p-6 animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1.5 bg-stone-300 dark:bg-stone-700 rounded-full mx-auto mb-4 sm:hidden" />
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-stone-900 dark:text-stone-100">
                  Cài đặt Ting Ting trên iPhone
                </h3>
                <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
                  Cài trực tiếp qua Safari mà không cần tải file .IPA hay App Store
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-9 h-9 rounded-xl flex items-center justify-center text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
                aria-label="Đóng hướng dẫn"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-5 space-y-3 text-sm text-stone-700 dark:text-stone-300">
              <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-stone-50 dark:bg-stone-800/60">
                <div className="w-8 h-8 rounded-xl bg-orange-100 dark:bg-orange-500/20 text-orange-600 dark:text-orange-300 flex items-center justify-center font-bold shrink-0">
                  1
                </div>
                <div>
                  <div className="font-semibold text-stone-900 dark:text-stone-100">Mở liên kết bằng Safari</div>
                  <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                    Chạm nút chia sẻ hoặc sao chép đường dẫn mở trong Safari trên iPhone / iPad.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-stone-50 dark:bg-stone-800/60">
                <div className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 flex items-center justify-center shrink-0">
                  <Share className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-semibold text-stone-900 dark:text-stone-100">Chọn nút Chia sẻ (Share)</div>
                  <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                    Nhấn biểu tượng mũi tên hướng lên ở thanh dưới cùng Safari.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-stone-50 dark:bg-stone-800/60">
                <div className="w-8 h-8 rounded-xl bg-orange-100 dark:bg-orange-500/20 text-orange-600 dark:text-orange-300 flex items-center justify-center shrink-0">
                  <PlusSquare className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-semibold text-stone-900 dark:text-stone-100">Thêm vào Màn hình chính</div>
                  <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                    Cuộn xuống chọn &ldquo;Thêm vào MH chính&rdquo; rồi bấm &ldquo;Thêm&rdquo;. Biểu tượng Ting Ting sẽ xuất hiện ngay trên iPhone.
                  </p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full min-h-[46px] rounded-2xl bg-stone-900 dark:bg-emerald-600 text-white text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer"
            >
              Đã hiểu
            </button>
          </div>
        </div>
      )}
    </>
  );
};
