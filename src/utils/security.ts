import type { SecuritySettings } from '../types';

const SECURITY_STORAGE_KEY = 'tingting_security_v1';

export const DEFAULT_SECURITY: SecuritySettings = {
  pinEnabled: false,
  pinHash: '',
  pinLength: 4,
  biometricEnabled: false,
  biometricCredentialId: '',
  autoLockOnHide: false,
};

export function loadSecuritySettings(): SecuritySettings {
  try {
    const raw = localStorage.getItem(SECURITY_STORAGE_KEY);
    if (!raw) return DEFAULT_SECURITY;
    const parsed = JSON.parse(raw) as Partial<SecuritySettings>;
    return {
      pinEnabled: Boolean(parsed.pinEnabled),
      pinHash: typeof parsed.pinHash === 'string' ? parsed.pinHash : '',
      pinLength: parsed.pinLength === 6 ? 6 : 4,
      biometricEnabled: Boolean(parsed.biometricEnabled),
      biometricCredentialId:
        typeof parsed.biometricCredentialId === 'string' ? parsed.biometricCredentialId : '',
      autoLockOnHide: Boolean(parsed.autoLockOnHide),
    };
  } catch {
    return DEFAULT_SECURITY;
  }
}

export function saveSecuritySettings(settings: SecuritySettings): void {
  localStorage.setItem(SECURITY_STORAGE_KEY, JSON.stringify(settings));
}

export async function hashPin(pin: string): Promise<string> {
  const salted = `tingting-emmay-jsc:${pin}:v1`;
  const encoder = new TextEncoder();
  const data = encoder.encode(salted);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function bufferToBase64Url(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBuffer(str: string): ArrayBuffer {
  const pad = '='.repeat((4 - (str.length % 4)) % 4);
  const base64 = (str + pad).replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

export async function isBiometricSupported(): Promise<boolean> {
  try {
    if (
      typeof window === 'undefined' ||
      !window.PublicKeyCredential ||
      typeof PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable !== 'function'
    ) {
      return false;
    }
    return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch {
    return false;
  }
}

export async function registerBiometric(userLabel: string): Promise<{ ok: boolean; credentialId?: string; message?: string }> {
  try {
    const supported = await isBiometricSupported();
    if (!supported) {
      return {
        ok: false,
        message: 'Thiết bị hoặc trình duyệt hiện tại chưa hỗ trợ Face ID / Vân tay trực tiếp. Bạn vẫn có thể dùng mã PIN để bảo vệ an toàn.',
      };
    }

    const challenge = crypto.getRandomValues(new Uint8Array(32));
    const userId = crypto.getRandomValues(new Uint8Array(16));

    const credential = (await navigator.credentials.create({
      publicKey: {
        challenge,
        rp: { name: 'Ting Ting - EmMay JSC' },
        user: {
          id: userId,
          name: userLabel || 'thanh-vien-tingting',
          displayName: userLabel || 'Thành viên Ting Ting',
        },
        pubKeyCredParams: [
          { alg: -7, type: 'public-key' },
          { alg: -257, type: 'public-key' },
        ],
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          userVerification: 'required',
          residentKey: 'preferred',
        },
        timeout: 60000,
      },
    })) as PublicKeyCredential | null;

    if (!credential) {
      return { ok: false, message: 'Không thể hoàn tất đăng ký sinh trắc học.' };
    }

    return { ok: true, credentialId: bufferToBase64Url(credential.rawId) };
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (msg.includes('NotAllowedError') || msg.toLowerCase().includes('cancel')) {
      return { ok: false, message: 'Đã hủy xác thực Face ID / Vân tay.' };
    }
    return {
      ok: false,
      message: 'Trình duyệt trong khung xem trước không cho phép gọi cảm biến Face ID / Vân tay. Khi mở trực tiếp trên Safari iPhone hoặc cài về màn hình chính, tính năng sẽ hoạt động.',
    };
  }
}

export async function verifyBiometric(credentialId: string): Promise<{ ok: boolean; message?: string }> {
  try {
    if (!credentialId) return { ok: false, message: 'Chưa đăng ký Face ID / Vân tay.' };
    const challenge = crypto.getRandomValues(new Uint8Array(32));
    const assertion = await navigator.credentials.get({
      publicKey: {
        challenge,
        allowCredentials: [
          {
            id: base64UrlToBuffer(credentialId),
            type: 'public-key',
            transports: ['internal'],
          },
        ],
        userVerification: 'required',
        timeout: 60000,
      },
    });
    return { ok: Boolean(assertion) };
  } catch {
    return { ok: false, message: 'Không xác thực được Face ID / Vân tay. Vui lòng nhập mã PIN.' };
  }
}
