import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ListingCard } from '../components/ListingCard';
import { SeoHead } from '../components/SeoHead';
import { LISTING_CATEGORIES, LISTING_CATEGORY_LABELS } from '../lib/constants';
import { fetchPublishedListings } from '../lib/listingsFirestoreService';
import type { Listing } from '../types';

export function ListingsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const q = searchParams.get('q') || '';
  const category = searchParams.get('category') || '';

  useEffect(() => {
    let active = true;
    fetchPublishedListings(500)
      .then((data) => active && setListings(data))
      .catch(() => active && setListings([]))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next, { replace: true });
  };

  const filtered = useMemo(() => {
    const qNorm = q.trim().toLowerCase();
    return listings.filter(
      (item) =>
        (!category || item.category === category) &&
        (!qNorm || `${item.title} ${item.description}`.toLowerCase().includes(qNorm)),
    );
  }, [listings, q, category]);

  return (
    <>
      <SeoHead title="المكتبة — سدنويا" description="تصفح محتوى مكتبة سدنويا حسب الصف." />
      <div className="sudnoya-container py-8 space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1E293B]">المكتبة</h1>
          <p className="text-sm text-[#5B6B7F] mt-1 tabular-nums">
            {loading ? 'جارٍ التحميل...' : `عدد العناصر: ${filtered.length}`}
          </p>
        </div>

        <div className="card-flat p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            value={q}
            onChange={(e) => updateParam('q', e.target.value)}
            placeholder="ابحث عن مادة أو درس..."
            aria-label="بحث"
            className="input-flat w-full px-3 py-2 text-sm"
          />
          <select
            value={category}
            onChange={(e) => updateParam('category', e.target.value)}
            aria-label="الصف"
            className="input-flat w-full px-3 py-2 text-sm"
          >
            <option value="">كل الصفوف</option>
            {LISTING_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {LISTING_CATEGORY_LABELS[c]}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="card-flat h-72 animate-pulse" />
        ) : filtered.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {filtered.map((item) => (
              <ListingCard key={item.id} listing={item} />
            ))}
          </div>
        ) : (
          <div className="surface-muted p-10 text-center text-sm text-[#5B6B7F]">
            لا يوجد محتوى مطابق.
          </div>
        )}
      </div>
    </>
  );
}
