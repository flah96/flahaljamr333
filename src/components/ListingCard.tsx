import { Link } from 'react-router-dom';
import { Images, Play, Tag } from 'lucide-react';
import { LISTING_CATEGORY_LABELS } from '../lib/constants';
import { getVideoThumbnail } from '../lib/mediaUtils';
import type { Listing } from '../types';
import { ListingPlaceholder } from './ListingPlaceholder';
import { SmartImage } from './SmartImage';

interface Props {
  listing: Listing;
}

export function ListingCard({ listing }: Props) {
  const thumb =
    listing.imageUrl ||
    listing.mediaUrls?.[0] ||
    getVideoThumbnail(listing.videoUrl) ||
    '';
  const totalImages =
    (listing.imageUrl ? 1 : 0) +
    (listing.mediaUrls?.filter((u) => u && u !== listing.imageUrl).length || 0);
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

        {listing.description ? (
          <p className="text-xs text-[#5B6B7F] leading-relaxed line-clamp-2">{listing.description}</p>
        ) : null}

        <div className="mt-auto pt-2.5 border-t border-[#E2E8F0] flex items-center gap-1 text-xs text-[#5B6B7F]">
          <Tag className="w-3 h-3 text-[#0B3B60]" />
          <span>{LISTING_CATEGORY_LABELS[listing.category]}</span>
        </div>
      </div>
    </Link>
  );
}
