import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, Search } from 'lucide-react';
import { ListingCard } from '../components/ListingCard';
import { SeoHead } from '../components/SeoHead';
import { LISTING_CATEGORIES, LISTING_CATEGORY_LABELS } from '../lib/constants';
import { fetchPublishedListings } from '../lib/listingsFirestoreService';
import type { Listing } from '../types';

export function HomePage() {
  const navigate = useNavigate();
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    let active = true;
    fetchPublishedListings(24)
      .then((data) => active && setListings(data))
      .catch(() => active && setListings([]))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/listings?q=${encodeURIComponent(q)}` : '/listings');
  };

  return (
    <>
      <SeoHead
        title="سدنويا — المكتبة التعليمية السودانية"
        description="مكتبة سدنويا: كتب وأوراق عمل وفيديوهات تعليمية للمنهج السوداني."
      />

      <section className="bg-white border-b border-[#E2E8F0]">
        <div className="sudnoya-container py-10 sm:py-14">
          <div className="max-w-3xl mx-auto text-center space-y-5">
            <h1 className="text-3xl sm:text-4xl font-bold text-[#1E293B] leading-tight">
              مكتبة <span className="heading-highlight-navy">سدنويا</span> التعليمية
            </h1>
            <p className="text-sm sm:text-base text-[#5B6B7F] leading-relaxed">
              كتب وأوراق عمل وفيديوهات تعليمية للمنهج السوداني.
            </p>
            <form onSubmit={handleSearch} className="card-flat p-2.5 flex gap-2.5">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث عن مادة أو درس..."
                aria-label="بحث"
                className="input-flat flex-1 min-w-0 px-3 py-2.5 text-sm"
              />
              <button type="submit" className="btn-amber py-2.5 px-4 text-sm font-bold gap-1.5 cursor-pointer">
                <Search className="w-4 h-4" />
                بحث
              </button>
            </form>
          </div>
        </div>
      </section>

      <section className="bg-[#0B3B60] py-8">
        <div className="sudnoya-container grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {LISTING_CATEGORIES.map((cat) => (
            <Link
              key={cat}
              to={`/listings?category=${cat}`}
              className="card-flat p-4 flex items-center gap-2 text-sm font-bold text-[#0B3B60]"
            >
              <BookOpen className="w-4 h-4 text-[#F29C1F] shrink-0" />
              <span>{LISTING_CATEGORY_LABELS[cat]}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="bg-[#F4F6F9] py-10">
        <div className="sudnoya-container space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-2xl font-bold text-[#1E293B]">أحدث المحتوى</h2>
            <Link to="/listings" className="btn-outline px-4 py-2 text-sm font-bold">
              عرض المكتبة كاملة
            </Link>
          </div>
          {loading ? (
            <div className="card-flat h-72 animate-pulse" />
          ) : listings.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {listings.map((item) => (
                <ListingCard key={item.id} listing={item} />
              ))}
            </div>
          ) : (
            <div className="card-flat p-8 text-center text-sm text-[#5B6B7F]">
              لا يوجد محتوى منشور بعد.
            </div>
          )}
        </div>
      </section>
    </>
  );
}
