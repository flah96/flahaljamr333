import { Link } from 'react-router-dom';
import { Images, MapPin, Play, Tag } from 'lucide-react';
import { LISTING_CATEGORY_LABELS, LISTING_TYPE_LABELS } from '../lib/constants';
import { formatNumber } from '../lib/format';
import { getVideoThumbnail } from '../lib/mediaUtils';
import type { Listing } from '../types';
import { ListingPlaceholder } from './ListingPlaceholder';
import { SmartImage } from './SmartImage';

interface Props {
  listing: Listing;
}

export function formatListingPrice(price: number | null, currency: 'SDG' | 'USD'): string {
  if (price === null || price <= 0) return 'السعر عند التواصل';
  const formatted = formatNumber(price);
  return currency === 'USD' ? `${formatted} $` : `${formatted} ج.س`;
}

export function ListingCard({ listing }: Props) {
  const typeColor =
    listing.listingType === 'rent'
      ? 'bg-[#FFF3DC] text-[#8C5100] border-[#F29C1F]/40'
      : listing.listingType === 'service'
        ? 'bg-[#E8F1F8] text-[#0B3B60] border-[#0B3B60]/20'
        : listing.listingType === 'post'
          ? 'bg-white text-[#1E293B] border-[#CBD5E1]'
          : 'bg-[#0B3B60] text-white border-[#0B3B60]';

  const thumb =
    listing.imageUrl ||
    listing.mediaUrls?.[0] ||
    getVideoThumbnail(listing.videoUrl) ||
    '';
  const totalImages =
    (listing.imageUrl ? 1 : 0) +
    (listing.mediaUrls?.filter((u) => u && u !== listing.imageUrl).length || 0);
  const showPrice =
    listing.listingType !== 'post' || (listing.price !== null && listing.price > 0);

  return (
    <Link
      to={`/listings/${listing.id}`}
      className="card-flat overflow-hidden flex flex-col hover:border-[#0B3B60] transition-colors group"
    >
      <div className="aspect-[4/3] bg-[#F4F6F9] border-b border-[#E2E8F0] relative overflow-hidden">
        <SmartImage
          src={thumb}
          alt={listing.title}
          fallbackNode={<ListingPlaceholder category={listing.category} />}
          className="w-full h-full"
        />
        <span
          className={`absolute top-2.5 right-2.5 px-2.5 py-0.5 text-[11px] font-bold rounded border ${typeColor}`}
        >
          {LISTING_TYPE_LABELS[listing.listingType]}
        </span>
        {listing.videoUrl ? (
          <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-bold rounded bg-[#0B3B60]/90 text-white">
            <Play className="w-3 h-3 fill-[#F29C1F] text-[#F29C1F]" />
            فيديو
          </span>
        ) : totalImages > 1 ? (
          <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-bold rounded bg-[#0B3B60]/90 text-white tabular-nums">
            <Images className="w-3 h-3 text-[#F29C1F]" />
            {totalImages}
          </span>
        ) : null}
      </div>

      <div className="p-4 flex flex-col gap-2.5 flex-1">
        <h3 className="text-[15px] font-bold text-[#1E293B] leading-snug line-clamp-2 group-hover:text-[#0B3B60]">
          {listing.title}
        </h3>

        {showPrice ? (
          <p className="text-base font-bold text-[#0B3B60] tabular-nums">
            {formatListingPrice(listing.price, listing.currency)}
          </p>
        ) : listing.description ? (
          <p className="text-xs text-[#5B6B7F] leading-relaxed line-clamp-2">
            {listing.description}
          </p>
        ) : null}

        <div className="mt-auto pt-2.5 border-t border-[#E2E8F0] flex items-center justify-between gap-2 text-xs text-[#5B6B7F]">
          <span className="inline-flex items-center gap-1 truncate">
            <MapPin className="w-3.5 h-3.5 shrink-0 text-[#F29C1F]" />
            <span className="truncate">{listing.city}</span>
          </span>
          <span className="inline-flex items-center gap-1 shrink-0">
            <Tag className="w-3 h-3 text-[#0B3B60]" />
            <span>{LISTING_CATEGORY_LABELS[listing.category]}</span>
          </span>
        </div>

        <p className="text-[11px] text-[#5B6B7F] truncate">
          المصدر: <span className="font-bold text-[#1E293B]">{listing.sourceName}</span>
        </p>
      </div>
    </Link>
  );
}
