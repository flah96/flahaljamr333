import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, ExternalLink, Tag } from 'lucide-react';
import { ListingCard } from '../components/ListingCard';
import { ListingPlaceholder } from '../components/ListingPlaceholder';
import { SeoHead } from '../components/SeoHead';
import { SmartImage } from '../components/SmartImage';
import { VideoEmbed } from '../components/VideoEmbed';
import {
  LISTING_CATEGORY_LABELS,
  safeExternalHref,
} from '../lib/constants';
import { formatArabicDate } from '../lib/format';
import {
  fetchListingById,
  fetchPublishedListings,
} from '../lib/listingsFirestoreService';
import type { Listing } from '../types';

export function ListingDetailPage() {
  const { id } = useParams();
  const [listing, setListing] = useState<Listing | null>(null);
  const [related, setRelated] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!id) {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const [item, all] = await Promise.all([
          fetchListingById(id),
          fetchPublishedListings(40),
        ]);
        if (!active) return;
        setListing(item);
        if (item) {
          setRelated(
            all
              .filter(
                (x) =>
                  x.id !== item.id &&
                  x.category === item.category,
              )
              .slice(0, 4),
          );
        }
      } catch {
        if (active) setListing(null);
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="sudnoya-container py-10">
        <div className="card-flat p-8 text-center text-[#5B6B7F]">
          جارٍ تحميل تفاصيل المحتوى...
        </div>
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="sudnoya-container py-10">
        <div className="card-flat p-8 text-center space-y-4 max-w-lg mx-auto">
          <h1 className="text-xl font-bold text-[#1E293B]">المحتوى غير موجود</h1>
          <p className="text-sm text-[#5B6B7F]">
            قد يكون هذا المحتوى أُزيل أو لم يعد متاحاً.
          </p>
          <Link to="/listings" className="btn-primary px-5 py-2 text-sm font-bold">
            العودة إلى المحتوى
          </Link>
        </div>
      </div>
    );
  }

  const safeHref = safeExternalHref(listing.externalUrl);
  const allImages = [
    ...(listing.imageUrl ? [listing.imageUrl] : []),
    ...(listing.mediaUrls || []).filter((u) => u && u !== listing.imageUrl),
  ];
  const hasVideo = Boolean(listing.videoUrl);

  return (
    <>
      <SeoHead
        title={`${listing.title} — سدنويا`}
        description={listing.description.slice(0, 150) || listing.title}
      />

      <div className="sudnoya-container py-8 space-y-8">
        <nav aria-label="مسار التنقل" className="text-xs text-[#5B6B7F] flex flex-wrap items-center gap-2">
          <Link to="/" className="hover:text-[#0B3B60]">الرئيسية</Link>
          <span aria-hidden="true">/</span>
          <Link to="/listings" className="hover:text-[#0B3B60]">المحتوى والمنشورات</Link>
          <span aria-hidden="true">/</span>
          <span className="text-[#1E293B] font-medium truncate max-w-xs">{listing.title}</span>
        </nav>

        <article className="card-flat p-5 sm:p-8 space-y-6">
          {hasVideo ? (
            <VideoEmbed url={listing.videoUrl} title={listing.title} />
          ) : null}

          <div className="flex flex-col gap-4">
            <span className="self-start px-3 py-1 rounded text-xs font-bold bg-[#E8F1F8] text-[#0B3B60] inline-flex items-center gap-1">
              <Tag className="w-3.5 h-3.5" />
              {LISTING_CATEGORY_LABELS[listing.category]}
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#1E293B] leading-snug">{listing.title}</h1>
            {listing.publishedAt || listing.updatedAt ? (
              <p className="text-xs text-[#5B6B7F]">
                {formatArabicDate(listing.publishedAt || listing.updatedAt)}
              </p>
            ) : null}
            {listing.description ? (
              <p className="text-sm sm:text-base text-[#334155] leading-relaxed whitespace-pre-line">
                {listing.description}
              </p>
            ) : null}

            {/* عارض الكتاب داخل الموقع */}
            {safeHref && /\.pdf($|\?)/i.test(listing.externalUrl) ? (
              <iframe
                src={`https://docs.google.com/viewer?embedded=true&url=${encodeURIComponent(safeHref)}`}
                title={listing.title}
                className="w-full h-[75vh] rounded border border-[#E2E8F0] bg-white"
              />
            ) : null}

            {/* أوراق العمل: الصورة كاملة دون قص، والضغط يفتحها بالحجم الأصلي */}
            {allImages.map((img, idx) => (
              <a key={img} href={img} target="_blank" rel="noopener noreferrer" className="block">
                <SmartImage
                  src={img}
                  alt={`${listing.title} - صورة ${idx + 1}`}
                  fallbackNode={<ListingPlaceholder category={listing.category} />}
                  objectFit="contain"
                  className="w-full h-auto rounded border border-[#E2E8F0]"
                />
              </a>
            ))}

            <div className="flex flex-wrap items-center gap-3 pt-2">
              {safeHref ? (
                <a href={safeHref} target="_blank" rel="noopener noreferrer" className="btn-amber px-6 py-2.5 text-sm font-bold gap-2">
                  <span>فتح الرابط</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
              ) : null}
              <Link to="/listings" className="btn-outline px-5 py-2.5 text-sm font-bold gap-1.5">
                <ArrowRight className="w-4 h-4" />
                العودة للمكتبة
              </Link>
            </div>
          </div>
        </article>

        {related.length > 0 ? (
          <section className="space-y-4">
            <h2 className="text-xl font-bold text-[#1E293B]">محتوى وعناصر مشابهة</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {related.map((item) => (
                <ListingCard key={item.id} listing={item} />
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </>
  );
}
