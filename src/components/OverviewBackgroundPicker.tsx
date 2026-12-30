import React, { useRef, useState } from 'react';
import { Check, Image as ImageIcon, RotateCcw, Upload } from 'lucide-react';
import { DEFAULT_OVERVIEW_BG, OVERVIEW_BG_PRESETS } from '../constants';
import type { OverviewBgConfig } from '../types';
import { compressImageFileToDataUrl, resolveOverviewBgSrc } from '../utils/background';
import { formatVND } from '../utils/format';

interface OverviewBackgroundPickerProps {
  value: OverviewBgConfig;
  familyName: string;
  balancePreview: number;
  onChange: (next: OverviewBgConfig) => { ok: boolean; error?: string };
}

export const OverviewBackgroundPicker: React.FC<OverviewBackgroundPickerProps> = ({
  value,
  familyName,
  balancePreview,
  onChange,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [uploading, setUploading] = useState(false);

  const previewSrc = resolveOverviewBgSrc(value);
  const alpha = Math.min(0.85, Math.max(0.25, value.overlayOpacity / 100));

  const applyConfig = (next: OverviewBgConfig, message?: string) => {
    setError('');
    const result = onChange(next);
    if (!result.ok) {
      setError(result.error || 'Không thể lưu hình nền.');
      return;
    }
    if (message) {
      setNotice(message);
      setTimeout(() => setNotice(''), 2500);
    }
  };

  const handleFileChange = async (file: File) => {
    setError('');
    if (!file.type.startsWith('image/')) {
      setError('Vui lòng chọn tệp ảnh hợp lệ (JPG, PNG hoặc WebP).');
      return;
    }
    setUploading(true);
    try {
      const compressed = await compressImageFileToDataUrl(file);
      applyConfig(
        {
          ...value,
          mode: 'custom',
          customDataUrl: compressed,
        },
        'Đã cập nhật hình nền Tổng quan từ ảnh của bạn.',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải ảnh này.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <section className="rounded-3xl bg-white dark:bg-[#17201C] border border-stone-200/80 dark:border-stone-800 p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <ImageIcon className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
              Hình nền mục Tổng quan
            </h2>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
              Chọn ảnh có sẵn, nền màu chuyển sắc hoặc tải ảnh gia đình riêng của bạn.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            applyConfig(
              { ...DEFAULT_OVERVIEW_BG, customDataUrl: '' },
              'Đã khôi phục hình nền mặc định.',
            )
          }
          className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-xl border border-stone-200 dark:border-stone-700 text-xs font-semibold text-stone-700 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-800 cursor-pointer shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Mặc định</span>
        </button>
      </div>

      {/* Live Preview */}
      <div
        className={`relative rounded-2xl overflow-hidden min-h-[132px] p-4 flex flex-col justify-between text-white ${
          previewSrc ? 'bg-stone-900' : 'bg-gradient-to-br from-orange-500 via-orange-600 to-emerald-600'
        }`}
      >
        {previewSrc && (
          <img
            src={previewSrc}
            alt="Xem trước hình nền Tổng quan"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
        )}
        <div
          className="absolute inset-0"
          style={{
            background: previewSrc
              ? `linear-gradient(to top, rgba(0,0,0,${Math.min(0.92, alpha + 0.18)}), rgba(0,0,0,${alpha * 0.72}) 55%, rgba(0,0,0,${alpha * 0.45}))`
              : `rgba(0,0,0,${alpha * 0.25})`,
          }}
        />
        <div className="relative z-10 text-xs text-white/85 font-medium truncate">
          Xem trước · {familyName}
        </div>
        <div className="relative z-10">
          <div className="text-xl font-extrabold tracking-tight tabular-nums">
            {formatVND(balancePreview)}
          </div>
          <div className="text-[11px] text-white/80">Chênh lệch thu chi tháng này</div>
        </div>
      </div>

      {/* Presets Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
        {OVERVIEW_BG_PRESETS.map((preset) => {
          const isSelected = preset.isGradient
            ? value.mode === 'gradient'
            : value.mode === 'preset' && value.presetId === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() =>
                applyConfig(
                  preset.isGradient
                    ? { ...value, mode: 'gradient' }
                    : { ...value, mode: 'preset', presetId: preset.id },
                )
              }
              className={`group relative rounded-2xl overflow-hidden border-2 text-left transition-all cursor-pointer ${
                isSelected
                  ? 'border-orange-500 ring-2 ring-orange-500/20'
                  : 'border-stone-200 dark:border-stone-700 hover:border-orange-300'
              }`}
            >
              <div className="aspect-[16/10] w-full relative">
                {preset.isGradient ? (
                  <div className="w-full h-full bg-gradient-to-br from-orange-500 via-orange-600 to-emerald-600" />
                ) : (
                  <img
                    src={preset.src}
                    alt={preset.label}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                  />
                )}
                {isSelected && (
                  <div className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-orange-500 text-white flex items-center justify-center shadow">
                    <Check className="w-3.5 h-3.5" />
                  </div>
                )}
              </div>
              <div className="px-2.5 py-2 bg-stone-50 dark:bg-stone-900/70 text-[11px] font-semibold text-stone-800 dark:text-stone-200 truncate">
                {preset.label}
              </div>
            </button>
          );
        })}
      </div>

      {/* Upload + Overlay Scrim Controls */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center pt-1">
        <div className="md:col-span-5">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleFileChange(f);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="w-full min-h-[46px] px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
          >
            <Upload className="w-4 h-4 shrink-0" />
            <span>
              {uploading
                ? 'Đang tối ưu ảnh...'
                : value.mode === 'custom'
                  ? 'Đổi ảnh riêng khác'
                  : 'Tải ảnh riêng từ máy'}
            </span>
          </button>
        </div>

        <div className="md:col-span-7 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <label
              htmlFor="overview-bg-overlay"
              className="font-semibold text-stone-700 dark:text-stone-300"
            >
              Độ tối lớp phủ (giúp chữ luôn dễ đọc)
            </label>
            <span className="font-bold tabular-nums text-orange-600 dark:text-orange-400">
              {value.overlayOpacity}%
            </span>
          </div>
          <input
            id="overview-bg-overlay"
            type="range"
            min={25}
            max={85}
            step={5}
            value={value.overlayOpacity}
            onChange={(e) =>
              applyConfig({ ...value, overlayOpacity: Number(e.target.value) })
            }
            className="w-full accent-orange-500 cursor-pointer"
          />
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-orange-50 dark:bg-orange-500/15 text-orange-800 dark:text-orange-200 text-xs font-medium">
          {error}
        </div>
      )}

      {notice && (
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 text-xs font-semibold">
          {notice}
        </div>
      )}
    </section>
  );
};
