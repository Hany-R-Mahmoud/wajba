import type { Language } from '../types';

export const UNSPECIFIED_UNIT = 'quantity not specified';
export const UNSPECIFIED_UNIT_AR = 'الكمية غير محددة';

export function roundQuantity(amount: number): number {
  return Math.round(amount * 1000) / 1000;
}

export function formatQuantity(
  item: { amount: number; unitEn: string; unitAr: string },
  language: Language,
  scale = 1,
): string {
  const unit = language === 'ar' ? item.unitAr : item.unitEn;
  if (item.unitEn === UNSPECIFIED_UNIT) return unit;
  const amount = roundQuantity(item.amount * scale);
  const digits = language === 'ar' ? new Intl.NumberFormat('ar-EG', { maximumFractionDigits: 3, useGrouping: false }).format(amount) : String(amount);
  return `${digits} ${unit}`.trim();
}
