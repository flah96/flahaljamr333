import type { Timestamp } from 'firebase/firestore';
import type { Phone } from '../types';

export function computePhoneSdgPrice(
  phone: Pick<Phone, 'usdPrice' | 'manualSdgPrice' | 'priceSource'>,
  exchangeRate: number | null,
): number | null {
  if (phone.priceSource === 'manual' && phone.manualSdgPrice !== null && phone.manualSdgPrice > 0) {
    return Math.round(phone.manualSdgPrice);
  }
  if (
    phone.priceSource === 'auto' &&
    phone.usdPrice !== null &&
    phone.usdPrice > 0 &&
    exchangeRate !== null &&
    exchangeRate > 0
  ) {
    return Math.round(phone.usdPrice * exchangeRate);
  }
  return null;
}

export function formatSdg(amount: number | null): string {
  if (amount === null || !Number.isFinite(amount) || amount <= 0) {
    return 'غير محدد بعد';
  }
  return `${new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(Math.round(amount))} ج.س`;
}

export function formatUsd(amount: number | null): string {
  if (amount === null || !Number.isFinite(amount) || amount <= 0) {
    return 'غير محدد';
  }
  return `$${new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(amount)}`;
}

export function formatNumber(amount: number | null): string {
  if (amount === null || !Number.isFinite(amount)) return '—';
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(amount);
}

export function formatArabicDate(ts: Timestamp | null | undefined): string {
  if (!ts) return 'غير محدد';
  try {
    const date = typeof ts.toDate === 'function' ? ts.toDate() : new Date(String(ts));
    if (Number.isNaN(date.getTime())) return 'غير محدد';
    return new Intl.DateTimeFormat('ar-SD', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(date);
  } catch {
    return 'غير محدد';
  }
}

export function slugifyLatin(value: string): string {
  const cleaned = value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return cleaned || `item-${Date.now()}`;
}

export function sanitizeId(value: string): string {
  const cleaned = value
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 100);
  return cleaned || `id-${Date.now()}`;
}

export function parseCsvLines(raw: string, maxItems: number, maxLen: number): string[] {
  return raw
    .split('\n')
    .map((line) => line.trim().slice(0, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}
