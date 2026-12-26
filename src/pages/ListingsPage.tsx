import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal } from 'lucide-react';
import { ListingCard } from '../components/ListingCard';
import { SeoHead } from '../components/SeoHead';
import {
  LISTING_CATEGORIES,
  LISTING_CATEGORY_LABELS,
  SUDAN_CITIES,
} from '../lib/constants';
import { fetchPublishedListings } from '../lib/listingsFirestoreService';
import type { Listing, ListingCategory, ListingType } from '../types';

type SortOption = 'newest' | 'price_asc' | 'price_desc';

export function ListingsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);

  const q = searchParams.get('q') || '';
  const city = searchParams.get('city') || '';
  const category = (searchParams.get('category') || '') as ListingCategory | '';
  const type = (searchParams.get('type') || '') as ListingType | '';
  const sort = (searchParams.get('sort') || 'newest') as SortOption;
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const data = await fetchPublishedListings(200);
        if (active) setListings(data);
      } catch {
        if (active) setListings([]);
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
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

  const clearFilters = () => {
    setSearchParams({}, { replace: true });
  };

  const filtered = useMemo(() => {
    const qNorm = q.trim().toLowerCase();
    const min = minPrice.trim() ? Number(minPrice) : null;
    const max = maxPrice.trim() ? Number(maxPrice) : null;

    const list = listings.filter((item) => {
      if (category && item.category !== category) return false;
      if (type && item.listingType !== type) return false;
      if (city && item.city !== city) return false;
      if (min !== null && Number.isFinite(min) && (item.price === null || item.price < min)) {
        return false;
      }
      if (max !== null && Number.isFinite(max) && (item.price === null || item.price > max)) {
        return false;
      }
      if (qNorm) {
        const hay = `${item.title} ${item.description} ${item.city} ${item.sourceName}`.toLowerCase();
        if (!hay.includes(qNorm)) return false;
      }
      return true;
    });

    if (sort === 'price_asc') {
      return [...list].sort((a, b) => (a.price ?? Number.MAX_SAFE_INTEGER) - (b.price ?? Number.MAX_SAFE_INTEGER));
    }
    if (sort === 'price_desc') {
      return [...list].sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
    }
    return list;
  }, [listings, q, city, category, type, sort, minPrice, maxPrice]);

  return (
    <>
      <SeoHead
        title="تصفح الإعلانات والخدمات — سدنويا"
        description="تصفح جميع إعلانات البيع والإيجار والخدمات في السودان حسب المدينة والقسم والسعر."
      />

      <div className="sudnoya-container py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#1E293B]">
              تصفح <span className="heading-highlight-navy">الإعلانات والخدمات</span>
            </h1>
            <p className="text-sm text-[#5B6B7F] mt-1 tabular-nums">
              {loading ? 'جارٍ التحميل...' : `عرض ${filtered.length} إعلان`}
            </p>
          </div>
          {(q || city || category || type || minPrice || maxPrice) ? (
            <button
              type="button"
              onClick={clearFilters}
              className="btn-outline px-4 py-2 text-xs font-bold cursor-pointer"
            >
              مسح الفلاتر
            </button>
          ) : null}
        </div>

        {/* Filters box */}
        <div className="card-flat p-4 sm:p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-[#0B3B60]">
            <SlidersHorizontal className="w-4 h-4" />
            <span>تصفية حسب المدينة والقسم والسعر</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <div className="relative lg:col-span-2 flex items-center">
              <Search className="w-4 h-4 text-[#5B6B7F] absolute right-3 pointer-events-none" />
              <input
                type="text"
                value={q}
                onChange={(e) => updateParam('q', e.target.value)}
                placeholder="ابحث بكلمة أو عنوان أو مصدر..."
                className="input-flat w-full pr-9 pl-3 py-2 text-sm"
              />
            </div>

            <select
              value={category}
              onChange={(e) => updateParam('category', e.target.value)}
              aria-label="القسم"
              className="input-flat px-3 py-2 text-sm"
            >
              <option value="">كل الأقسام</option>
              {LISTING_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {LISTING_CATEGORY_LABELS[c]}
                </option>
              ))}
            </select>

            <select
              value={city}
              onChange={(e) => updateParam('city', e.target.value)}
              aria-label="المدينة"
              className="input-flat px-3 py-2 text-sm"
            >
              <option value="">كل المدن</option>
              {SUDAN_CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={type}
              onChange={(e) => updateParam('type', e.target.value)}
              aria-label="نوع العرض"
              className="input-flat px-3 py-2 text-sm"
            >
              <option value="">البيع / الإيجار / الخدمات / المنشورات</option>
              <option value="sale">بيع</option>
              <option value="rent">إيجار</option>
              <option value="service">خدمة</option>
              <option value="post">منشور</option>
            </select>

            <select
              value={sort}
              onChange={(e) => updateParam('sort', e.target.value)}
              aria-label="الترتيب"
              className="input-flat px-3 py-2 text-sm"
            >
              <option value="newest">الأحدث</option>
              <option value="price_asc">الأقل سعراً</option>
              <option value="price_desc">الأعلى سعراً</option>
            </select>
          </div>

          <div className="grid grid-cols-2 sm:w-96 gap-3">
            <input
              type="number"
              min="0"
              value={minPrice}
              onChange={(e) => updateParam('minPrice', e.target.value)}
              placeholder="أقل سعر"
              className="input-flat px-3 py-1.5 text-sm tabular-nums"
            />
            <input
              type="number"
              min="0"
              value={maxPrice}
              onChange={(e) => updateParam('maxPrice', e.target.value)}
              placeholder="أعلى سعر"
              className="input-flat px-3 py-1.5 text-sm tabular-nums"
            />
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="card-flat h-72 animate-pulse bg-white" />
            ))}
          </div>
        ) : filtered.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {filtered.map((item) => (
              <ListingCard key={item.id} listing={item} />
            ))}
          </div>
        ) : (
          <div className="surface-muted p-10 text-center space-y-2">
            <p className="font-bold text-[#1E293B]">لا توجد إعلانات مطابقة حالياً</p>
            <p className="text-sm text-[#5B6B7F]">
              جرّب تغيير الفلاتر أو ربط مصدر تغذية رسمي من لوحة الإدارة لإضافة الإعلانات تلقائياً.
            </p>
          </div>
        )}
      </div>
    </>
  );
}
