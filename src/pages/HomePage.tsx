import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Building2,
  Car,
  Newspaper,
  Package,
  RefreshCw,
  Search,
  Smartphone,
  Wrench,
} from 'lucide-react';
import { ListingCard } from '../components/ListingCard';
import { SeoHead } from '../components/SeoHead';
import {
  LISTING_CATEGORIES,
  LISTING_CATEGORY_LABELS,
  SUDAN_CITIES,
} from '../lib/constants';
import { fetchPublishedListings } from '../lib/listingsFirestoreService';
import type { Listing, ListingCategory } from '../types';

const CATEGORY_ICONS: Record<ListingCategory, typeof Building2> = {
  realestate: Building2,
  cars: Car,
  electronics: Smartphone,
  services: Wrench,
  products: Package,
  general: Newspaper,
};

export function HomePage() {
  const navigate = useNavigate();
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [city, setCity] = useState('');
  const [listingType, setListingType] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const data = await fetchPublishedListings(24);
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

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set('q', searchQuery.trim());
    if (city) params.set('city', city);
    if (listingType) params.set('type', listingType);
    navigate(`/listings${params.toString() ? `?${params.toString()}` : ''}`);
  };

  return (
    <>
      <SeoHead
        title="سدنويا — دليل المنتجات والخدمات والإعلانات في السودان"
        description="منصة سدنويا لمتابعة إعلانات البيع والإيجار والخدمات في السودان مصنّفة حسب المدينة والسعر عبر مصادر التغذية الرسمية."
      />

      {/* Flat white hero section matching Sudnoya identity */}
      <section className="bg-white border-b border-[#E2E8F0]">
        <div className="sudnoya-container py-10 sm:py-14">
          <div className="max-w-3xl mx-auto text-center space-y-5">
            <span className="inline-block bg-[#FFF3DC] text-[#8C5100] text-xs font-bold px-3 py-1 rounded">
              مرحباً بك في سدنويا
            </span>

            <h1 className="text-3xl sm:text-4xl font-bold text-[#1E293B] leading-tight">
              إعلانات <span className="heading-highlight-navy">البيع والإيجار والخدمات</span> في السودان
            </h1>

            <p className="text-sm sm:text-base text-[#5B6B7F] leading-relaxed max-w-2xl mx-auto">
              تصفح العقارات والسيارات والإلكترونيات والخدمات مصنّفة حسب المدينة والسعر من مصادر التغذية الرسمية المربوطة بالمنصة.
            </p>

            {/* Unified search bar */}
            <form
              onSubmit={handleSearch}
              className="card-flat p-2.5 sm:p-3 grid grid-cols-1 sm:grid-cols-12 gap-2.5 text-right"
            >
              <div className="sm:col-span-5 relative flex items-center">
                <Search className="w-4 h-4 text-[#5B6B7F] absolute right-3 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ابحث عن شقة، سيارة، خدمة، هاتف..."
                  className="input-flat w-full pr-9 pl-3 py-2.5 text-sm"
                />
              </div>

              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                aria-label="المدينة"
                className="input-flat sm:col-span-3 px-3 py-2.5 text-sm"
              >
                <option value="">كل المدن</option>
                {SUDAN_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <select
                value={listingType}
                onChange={(e) => setListingType(e.target.value)}
                aria-label="نوع العرض"
                className="input-flat sm:col-span-2 px-3 py-2.5 text-sm"
              >
                <option value="">الكل</option>
                <option value="sale">بيع</option>
                <option value="rent">إيجار</option>
                <option value="service">خدمة</option>
                <option value="post">منشور</option>
              </select>

              <button
                type="submit"
                className="btn-amber sm:col-span-2 py-2.5 px-4 text-sm font-bold cursor-pointer"
              >
                بحث
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Navy category strip */}
      <section className="bg-[#0B3B60] text-white">
        <div className="sudnoya-container py-4">
          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-6">
            {LISTING_CATEGORIES.map((cat) => {
              const Icon = CATEGORY_ICONS[cat];
              return (
                <Link
                  key={cat}
                  to={`/listings?category=${cat}`}
                  className="inline-flex items-center gap-2 text-sm font-bold text-white/90 hover:text-[#F29C1F] transition-colors whitespace-nowrap"
                >
                  <Icon className="w-4 h-4 text-[#F29C1F]" />
                  <span>{LISTING_CATEGORY_LABELS[cat]}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Latest published listings */}
      <section className="bg-[#F4F6F9] py-10 sm:py-12">
        <div className="sudnoya-container space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold text-[#1E293B]">
                أحدث <span className="heading-highlight-navy">الإعلانات والمنشورات</span>
              </h2>
              <p className="text-sm text-[#5B6B7F] mt-1">
                تظهر هنا جميع الإعلانات والصور والفيديوهات والمنشورات المنشورة مباشرة من الإدارة أو مصادر التغذية.
              </p>
            </div>
            <Link to="/listings" className="btn-outline px-4 py-2 text-sm font-bold">
              عرض كل الإعلانات
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="card-flat h-72 bg-white animate-pulse" />
              ))}
            </div>
          ) : listings.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {listings.map((item) => (
                <ListingCard key={item.id} listing={item} />
              ))}
            </div>
          ) : (
            <div className="card-flat p-8 sm:p-10 text-center space-y-3 max-w-2xl mx-auto">
              <div className="w-12 h-12 rounded bg-[#E8F1F8] text-[#0B3B60] mx-auto flex items-center justify-center">
                <RefreshCw className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-[#1E293B]">
                بانتظار ربط أول مصدر تغذية رسمي
              </h3>
              <p className="text-sm text-[#5B6B7F] leading-relaxed">
                لا يعرض سدنويا أي إعلانات وهمية. بمجرد إضافة رابط تغذية رسمي معتمد من لوحة الإدارة أو رفع ملف التغذية، تُجلب جميع الإعلانات وتُنشر هنا تلقائياً مصنّفة حسب المدينة والسعر.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Quick cities grid */}
      <section className="bg-white py-10 border-t border-[#E2E8F0]">
        <div className="sudnoya-container space-y-5">
          <h2 className="text-xl sm:text-2xl font-bold text-[#1E293B] text-center">
            تصفح حسب <span className="heading-highlight-amber">المدينة</span>
          </h2>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {SUDAN_CITIES.map((c) => (
              <Link
                key={c}
                to={`/listings?city=${encodeURIComponent(c)}`}
                className="btn-outline px-4 py-2 text-sm font-bold hover:border-[#0B3B60]"
              >
                {c}
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
