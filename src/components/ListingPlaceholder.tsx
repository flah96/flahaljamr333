import {
  Building2,
  Car,
  Newspaper,
  Package,
  Smartphone,
  Wrench,
} from 'lucide-react';
import { LISTING_CATEGORY_LABELS } from '../lib/constants';
import type { ListingCategory } from '../types';

const CATEGORY_ICON_MAP: Record<ListingCategory, typeof Package> = {
  realestate: Building2,
  cars: Car,
  electronics: Smartphone,
  services: Wrench,
  products: Package,
  general: Newspaper,
};

interface Props {
  category: ListingCategory;
  compact?: boolean;
  className?: string;
}

export function ListingPlaceholder({ category, compact = false, className = '' }: Props) {
  const Icon = CATEGORY_ICON_MAP[category] || Package;
  const label = LISTING_CATEGORY_LABELS[category] || 'محتوى عام';

  if (compact) {
    return (
      <div
        aria-label={label}
        className={`w-full h-full flex items-center justify-center bg-[#E8F1F8] text-[#0B3B60] ${className}`}
      >
        <Icon className="w-5 h-5" />
      </div>
    );
  }

  return (
    <div
      role="img"
      aria-label={`لا توجد صورة مرفقة — ${label}`}
      className={`w-full h-full flex flex-col items-center justify-center gap-2 bg-[#F4F6F9] text-[#5B6B7F] p-4 text-center ${className}`}
    >
      <div className="w-12 h-12 rounded-md bg-[#E8F1F8] text-[#0B3B60] flex items-center justify-center">
        <Icon className="w-6 h-6" />
      </div>
      <p className="text-xs font-bold text-[#0B3B60]">{label}</p>
      <p className="text-[11px] text-[#5B6B7F]">لا توجد صورة مرفقة من المصدر</p>
    </div>
  );
}
