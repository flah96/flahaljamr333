import { BookOpen } from 'lucide-react';
import { LISTING_CATEGORY_LABELS } from '../lib/constants';
import type { ListingCategory } from '../types';

interface Props {
  category: ListingCategory;
  compact?: boolean;
  className?: string;
}

export function ListingPlaceholder({ category, compact = false, className = '' }: Props) {
  const label = LISTING_CATEGORY_LABELS[category] || 'مواد عامة';
  return (
    <div
      role="img"
      aria-label={label}
      className={`w-full h-full flex flex-col items-center justify-center gap-2 bg-[#E8F1F8] text-[#0B3B60] text-center ${className}`}
    >
      <BookOpen className={compact ? 'w-5 h-5' : 'w-10 h-10'} />
      {compact ? null : <p className="text-xs font-bold">{label}</p>}
    </div>
  );
}
