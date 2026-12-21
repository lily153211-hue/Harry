import type { SafeUser, User, UserRole } from '../types';

/**
 * Security utilities for the Online Repair Notification System prototype.
 *
 * Production migration note:
 * - Password hashing MUST be performed server-side using bcrypt, scrypt, or Argon2id.
 * - CSRF tokens MUST be issued by the server and validated in middleware.
 * - Sessions MUST use HttpOnly/Secure cookies or short-lived signed JWTs verified on the server.
 * - SQL queries in the future MySQL backend MUST use parameterized prepared statements (never string concatenation).
 */

export const SESSION_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB
const ALLOWED_IMAGE_MIME = ['image/jpeg', 'image/png', 'image/webp'];

function bufferToHex(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function generateRandomToken(byteLength = 16): string {
  const array = new Uint8Array(byteLength);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(array);
  } else {
    for (let i = 0; i < byteLength; i += 1) {
      array[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(array)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Hash a password with a per-user random salt using Web Crypto SHA-256.
 * Returns `salt:hexDigest`.
 */
export async function hashPassword(password: string, existingSalt?: string): Promise<string> {
  const salt = existingSalt ?? `ff_salt_${generateRandomToken(8)}`;
  const encoder = new TextEncoder();
  const data = encoder.encode(`${salt}:${password}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return `${salt}:${bufferToHex(digest)}`;
}

/**
 * Constant-time string comparison to reduce timing side-channel differences.
 */
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const separatorIndex = storedHash.indexOf(':');
  if (separatorIndex <= 0) return false;
  const salt = storedHash.slice(0, separatorIndex);
  const computed = await hashPassword(password, salt);
  return safeEqual(computed, storedHash);
}

/**
 * Strip passwordHash before passing user objects to UI state.
 */
export function toSafeUser(user: User): SafeUser {
  const { passwordHash: _omit, ...safe } = user;
  return safe;
}

/**
 * Sanitize plain-text input by trimming and removing control characters / dangerous angle brackets.
 * Note: React JSX already escapes rendered text to prevent XSS; this adds defense-in-depth at the data boundary.
 */
export function sanitizeText(value: string, maxLength = 500): string {
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLength);
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/[\s-]/g, '');
  return /^0\d{8,9}$/.test(digits);
}

export function isValidUsername(username: string): boolean {
  return /^[a-zA-Z0-9_.-]{3,32}$/.test(username.trim());
}

export function evaluatePasswordStrength(password: string): {
  valid: boolean;
  score: number;
  label: string;
} {
  let score = 0;
  if (password.length >= 6) score += 1;
  if (password.length >= 10) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (password.length < 6) {
    return { valid: false, score: 0, label: 'สั้นเกินไป (อย่างน้อย 6 ตัวอักษร)' };
  }
  if (score <= 2) return { valid: true, score: 1, label: 'ความปลอดภัยระดับปานกลาง' };
  if (score <= 3) return { valid: true, score: 2, label: 'ความปลอดภัยระดับดี' };
  return { valid: true, score: 3, label: 'ความปลอดภัยระดับสูง' };
}

/**
 * Validate uploaded image file against MIME allowlist, extension, size cap, and binary magic bytes.
 */
export async function validateImageUpload(file: File): Promise<{
  ok: boolean;
  error?: string;
  dataUrl?: string;
}> {
  if (!ALLOWED_IMAGE_MIME.includes(file.type)) {
    return {
      ok: false,
      error: 'อนุญาตเฉพาะไฟล์รูปภาพชนิด JPG, PNG หรือ WebP เท่านั้น',
    };
  }

  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (!['jpg', 'jpeg', 'png', 'webp'].includes(ext)) {
    return {
      ok: false,
      error: 'นามสกุลไฟล์ไม่ถูกต้อง เพื่อความปลอดภัยระบบรองรับเฉพาะ .jpg, .png, .webp',
    };
  }

  if (file.size > MAX_IMAGE_BYTES) {
    return {
      ok: false,
      error: 'ขนาดไฟล์เกินกำหนด (สูงสุดไม่เกิน 2 MB)',
    };
  }

  // Inspect magic bytes to guard against spoofed extensions
  const headerBuffer = await file.slice(0, 12).arrayBuffer();
  const bytes = new Uint8Array(headerBuffer);
  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const isPng =
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  const isWebp =
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50;

  if (!isJpeg && !isPng && !isWebp) {
    return {
      ok: false,
      error: 'ไฟล์รูปภาพไม่ถูกต้องหรืออาจถูกปลอมแปลงชนิดไฟล์',
    };
  }

  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result.startsWith('data:image/')) {
        resolve({ ok: false, error: 'ไม่สามารถอ่านข้อมูลรูปภาพได้' });
        return;
      }
      resolve({ ok: true, dataUrl: result });
    };
    reader.onerror = () => resolve({ ok: false, error: 'เกิดข้อผิดพลาดระหว่างอ่านไฟล์' });
    reader.readAsDataURL(file);
  });
}

/**
 * In-memory CSRF token guard for state-mutating actions within the SPA session.
 */
let activeCsrfToken = generateRandomToken(24);

export function getCsrfToken(): string {
  return activeCsrfToken;
}

export function rotateCsrfToken(): string {
  activeCsrfToken = generateRandomToken(24);
  return activeCsrfToken;
}

export function verifyCsrfToken(token: string): boolean {
  return Boolean(token) && safeEqual(token, activeCsrfToken);
}

/**
 * Client-side RBAC guard (always duplicate strictly on the backend API when connected).
 */
export function hasRole(user: SafeUser | null, required: UserRole): boolean {
  if (!user || user.status !== 'active') return false;
  return user.role === required;
}
