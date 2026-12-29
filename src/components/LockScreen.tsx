import React, { useEffect, useState } from 'react';
import { Delete, ScanFace, Lock } from 'lucide-react';
import { TING_TING_ICON_SRC } from '../constants';
import type { SecuritySettings } from '../types';
import { hashPin, verifyBiometric } from '../utils/security';

interface LockScreenProps {
  security: SecuritySettings;
  onUnlock: () => void;
}

export const LockScreen: React.FC<LockScreenProps> = ({ security, onUnlock }) => {
  const [digits, setDigits] = useState('');
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);

  const triggerBiometric = async () => {
    setError('');
    setChecking(true);
    const res = await verifyBiometric(security.biometricCredentialId);
    setChecking(false);
    if (res.ok) {
      onUnlock();
    } else if (res.message) {
      setError(res.message);
    }
  };

  useEffect(() => {
    if (digits.length === security.pinLength && security.pinHash) {
      void (async () => {
        setChecking(true);
        const h = await hashPin(digits);
        setChecking(false);
        if (h === security.pinHash) {
          setDigits('');
          setError('');
          onUnlock();
        } else {
          setError('Mã PIN chưa chính xác. Vui lòng thử lại.');
          setDigits('');
        }
      })();
    }
  }, [digits, security.pinLength, security.pinHash, onUnlock]);

  const appendDigit = (d: string) => {
    if (checking || digits.length >= security.pinLength) return;
    setError('');
    setDigits((prev) => prev + d);
  };

  const backspace = () => {
    setError('');
    setDigits((prev) => prev.slice(0, -1));
  };

  return (
    <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#F6F7F5] dark:bg-[#0D1310] p-6">
      <div className="w-full max-w-xs flex flex-col items-center">
        <div className="w-16 h-16 rounded-2xl overflow-hidden shadow-md border border-stone-200 dark:border-stone-800 bg-white mb-4">
          <img
            src={TING_TING_ICON_SRC}
            alt="Ting Ting"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
        <h1 className="text-xl font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2">
          <Lock className="w-4 h-4 text-orange-500" />
          <span>Ting Ting đang khóa</span>
        </h1>
        <p className="text-xs text-stone-500 dark:text-stone-400 mt-1 text-center">
          Nhập mã PIN {security.pinLength} số hoặc dùng Face ID / Vân tay để mở khóa
        </p>

        <div className="flex items-center gap-3 mt-6 mb-3">
          {Array.from({ length: security.pinLength }).map((_, idx) => {
            const filled = idx < digits.length;
            return (
              <div
                key={idx}
                className={`w-3.5 h-3.5 rounded-full transition-transform ${
                  filled
                    ? 'bg-orange-500 scale-110'
                    : 'bg-stone-300 dark:bg-stone-700'
                }`}
              />
            );
          })}
        </div>

        <div className="min-h-[20px] text-xs font-medium text-orange-600 dark:text-orange-400 text-center mb-4">
          {error}
        </div>

        <div className="grid grid-cols-3 gap-3 w-full">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => appendDigit(n)}
              className="h-16 rounded-2xl bg-white dark:bg-[#17201C] border border-stone-200/80 dark:border-stone-800 text-xl font-bold text-stone-900 dark:text-stone-100 active:scale-95 transition-transform cursor-pointer tabular-nums"
            >
              {n}
            </button>
          ))}

          {security.biometricEnabled ? (
            <button
              type="button"
              onClick={triggerBiometric}
              className="h-16 rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
              aria-label="Mở bằng Face ID hoặc vân tay"
            >
              <ScanFace className="w-6 h-6" />
            </button>
          ) : (
            <div />
          )}

          <button
            type="button"
            onClick={() => appendDigit('0')}
            className="h-16 rounded-2xl bg-white dark:bg-[#17201C] border border-stone-200/80 dark:border-stone-800 text-xl font-bold text-stone-900 dark:text-stone-100 active:scale-95 transition-transform cursor-pointer tabular-nums"
          >
            0
          </button>

          <button
            type="button"
            onClick={backspace}
            className="h-16 rounded-2xl bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
            aria-label="Xóa số"
          >
            <Delete className="w-6 h-6" />
          </button>
        </div>

        <p className="text-[11px] text-stone-400 dark:text-stone-500 mt-6">
          Ting Ting · by EmMay JSC
        </p>
      </div>
    </div>
  );
};
