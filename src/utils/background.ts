import { DEFAULT_OVERVIEW_BG, OVERVIEW_BG_PRESETS } from '../constants';
import type { OverviewBgConfig } from '../types';

const STORAGE_KEY = 'tingting_overview_bg_v1';

export function loadOverviewBg(): OverviewBgConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_OVERVIEW_BG;
    const parsed = JSON.parse(raw) as Partial<OverviewBgConfig>;
    const mode =
      parsed.mode === 'custom' || parsed.mode === 'gradient' || parsed.mode === 'preset'
        ? parsed.mode
        : 'preset';
    const presetExists = OVERVIEW_BG_PRESETS.some((p) => p.id === parsed.presetId && !p.isGradient);
    const presetId = presetExists && parsed.presetId ? parsed.presetId : DEFAULT_OVERVIEW_BG.presetId;
    const customDataUrl = typeof parsed.customDataUrl === 'string' ? parsed.customDataUrl : '';
    const overlayOpacity =
      typeof parsed.overlayOpacity === 'number' && Number.isFinite(parsed.overlayOpacity)
        ? Math.min(85, Math.max(25, Math.round(parsed.overlayOpacity)))
        : DEFAULT_OVERVIEW_BG.overlayOpacity;

    if (mode === 'custom' && !customDataUrl) {
      return { ...DEFAULT_OVERVIEW_BG, overlayOpacity };
    }
    return { mode, presetId, customDataUrl, overlayOpacity };
  } catch {
    return DEFAULT_OVERVIEW_BG;
  }
}

export function saveOverviewBg(config: OverviewBgConfig): { ok: boolean; error?: string } {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: 'Dung lượng bộ nhớ trình duyệt đã đầy. Vui lòng chọn ảnh nhẹ hơn hoặc dùng ảnh mẫu có sẵn.',
    };
  }
}

export function resolveOverviewBgSrc(config: OverviewBgConfig): string | null {
  if (config.mode === 'gradient') return null;
  if (config.mode === 'custom' && config.customDataUrl) return config.customDataUrl;
  const preset = OVERVIEW_BG_PRESETS.find((p) => p.id === config.presetId && !p.isGradient);
  return preset?.src ?? OVERVIEW_BG_PRESETS[0].src;
}

export function compressImageFileToDataUrl(file: File, maxWidth = 1280, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Không thể đọc tệp hình ảnh.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Tệp hình ảnh không hợp lệ hoặc trình duyệt chưa hỗ trợ định dạng này.'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Không thể xử lý ảnh trên trình duyệt này.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}
