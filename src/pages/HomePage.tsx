import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BatteryCharging,
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Gamepad2,
  Layers,
  Search,
  Smartphone,
  Wallet,
} from 'lucide-react';
import { PhoneCard } from '../components/PhoneCard';
import { SeoHead } from '../components/SeoHead';
import { SmartImage } from '../components/SmartImage';
import { useCatalog } from '../context/CatalogContext';
import { PRICE_TIERS, USAGE_DESCRIPTIONS, USAGE_LABELS } from '../lib/constants';
import { formatUsd } from '../lib/format';
import { INITIAL_BRANDS } from '../lib/initialCatalog';
import type { UsageTag } from '../types';

type CategoryPanelId = 'usage' | 'price' | 'brand';

export function HomePage() {
  const navigate = useNavigate();
  const { phones, brands, settings, loading } = useCatalog();
  const [searchQuery, setSearchQuery] = useState('');
  const [activePanel, setActivePanel] = useState<CategoryPanelId>('usage');
  const [currentIndex, setCurrentIndex] = useState(0);
  const carouselRef = useRef<HTMLDivElement>(null);

  const latestPhones = useMemo(() => phones.slice(0, 20), [phones]);

  const featuredPhones = useMemo(
    () =>
      phones
        .filter((p) => p.isFeatured)
        .sort((a, b) => a.featuredOrder - b.featuredOrder)
        .slice(0, 12),
    [phones],
  );

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return phones
      .filter((p) => {
        const brand = brands.find((b) => b.id === p.brandId);
        return (
          p.name.toLowerCase().includes(q) ||
          p.modelCode.toLowerCase().includes(q) ||
          brand?.name.toLowerCase().includes(q) ||
          brand?.nameAr.toLowerCase().includes(q)
        );
      })
      .slice(0, 6);
  }, [searchQuery, phones, brands]);

  const displayBrands = useMemo(() => {
    if (brands.length > 0) return brands;
    return INITIAL_BRANDS.map((b) => ({
      ...b,
      logoUrl: '',
      parentLogoUrl: '',
      createdAt: null,
      updatedAt: null,
    }));
  }, [brands]);

  useEffect(() => {
    const el = carouselRef.current;
    if (!el || latestPhones.length === 0) return;

    const handleScroll = () => {
      const card = el.querySelector<HTMLElement>('[data-carousel-card="true"]');
      if (!card) return;
      const step = card.offsetWidth + 16;
      const rawIdx = Math.round(Math.abs(el.scrollLeft) / step);
      setCurrentIndex(Math.max(0, Math.min(latestPhones.length - 1, rawIdx)));
    };

    el.addEventListener('scroll', handleScroll, { passive: true });
    return () => el.removeEventListener('scroll', handleScroll);
  }, [latestPhones.length]);

  const scrollCarousel = (direction: 'next' | 'prev') => {
    const el = carouselRef.current;
    if (!el || latestPhones.length === 0) return;
    const card = el.querySelector<HTMLElement>('[data-carousel-card="true"]');
    const step = card ? card.offsetWidth + 16 : 280;
    const nextIdx =
      direction === 'next'
        ? Math.min(latestPhones.length - 1, currentIndex + 1)
        : Math.max(0, currentIndex - 1);
    setCurrentIndex(nextIdx);
    el.scrollTo({ left: -nextIdx * step, behavior: 'auto' });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/brands?q=${encodeURIComponent(q)}` : '/brands');
  };

  const usageCards: { tag: UsageTag; icon: typeof Camera }[] = [
    { tag: 'camera', icon: Camera },
    { tag: 'gaming', icon: Gamepad2 },
    { tag: 'battery', icon: BatteryCharging },
  ];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'سدنويا — Sudnoya',
    url: typeof window !== 'undefined' ? window.location.origin : '',
    description:
      'دليل سوداني لاختيار الهاتف المناسب في السودان مع مقارنة المواصفات والأسعار التقريبية بالجنيه السوداني.',
    inLanguage: 'ar',
  };

  const categoryButtons: { id: CategoryPanelId; label: string; icon: typeof Layers }[] = [
    { id: 'usage', label: 'حسب الاستخدام', icon: Layers },
    { id: 'price', label: 'حسب السعر', icon: Wallet },
    { id: 'brand', label: 'حسب الشركة', icon: Smartphone },
  ];

  const renderCategoryContent = (panelId: CategoryPanelId) => {
    if (panelId === 'usage') {
      return (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {usageCards.map(({ tag, icon: Icon }) => (
            <Link
              key={tag}
              to={`/brands?usage=${tag}`}
              className="surface-muted p-4 hover:border-[#0B3B60] transition-colors flex flex-col gap-2"
            >
              <span className="w-9 h-9 rounded bg-[#E8F1F8] text-[#0B3B60] inline-flex items-center justify-center">
                <Icon className="w-4 h-4" />
              </span>
              <span className="font-bold text-[#1E293B] text-sm">{USAGE_LABELS[tag]}</span>
              <span className="text-xs text-[#5B6B7F] leading-relaxed">
                {USAGE_DESCRIPTIONS[tag]}
              </span>
            </Link>
          ))}
        </div>
      );
    }

    if (panelId === 'price') {
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {PRICE_TIERS.map((tier) => (
            <Link
              key={tier.id}
              to={`/brands?tier=${tier.id}`}
              className="surface-muted p-4 hover:border-[#0B3B60] transition-colors flex flex-col gap-1"
            >
              <span className="font-bold text-[#1E293B] text-sm">{tier.label}</span>
              <span className="text-xs font-bold text-[#0B3B60] tabular-nums">
                {tier.maxUsd
                  ? `${formatUsd(tier.minUsd || 1)} – ${formatUsd(tier.maxUsd)}`
                  : `أكثر من ${formatUsd(tier.minUsd)}`}
              </span>
              <span className="text-xs text-[#5B6B7F]">{tier.description}</span>
            </Link>
          ))}
          {settings.exchangeRate ? (
            <p className="sm:col-span-2 text-xs text-[#5B6B7F] tabular-nums pt-1">
              سعر الصرف المعتمد حالياً للحساب التقريبي:{' '}
              {new Intl.NumberFormat('en-US').format(settings.exchangeRate)} ج.س / دولار.
            </p>
          ) : null}
        </div>
      );
    }

    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        {displayBrands.map((b) => (
          <Link
            key={b.id}
            to={`/brands?brand=${encodeURIComponent(b.slug)}`}
            className="surface-muted p-3 hover:border-[#0B3B60] transition-colors flex flex-col gap-0.5"
          >
            <span className="font-bold text-[#0B3B60] font-latin text-sm">{b.name}</span>
            <span className="text-[11px] text-[#5B6B7F] truncate">
              {b.parentCompanyName || b.nameAr}
            </span>
          </Link>
        ))}
      </div>
    );
  };

  return (
    <>
      <SeoHead
        title="سدنويا — دليل اختيار الهواتف في السودان"
        description="دليل سوداني سريع وخفيف لاختيار الهاتف المناسب في السودان: أحدث الهواتف، مقارنة حتى 3 هواتف، ترشيحات حسب الميزانية والاستخدام، وأسعار تقريبية بالجنيه السوداني."
        jsonLd={jsonLd}
      />

      {/* Hero Section — Flat white split layout inspired by reference */}
      <section className="bg-white py-8 sm:py-12">
        <div className="sudnoya-container grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5 text-right">
            <p className="text-sm font-bold text-[#8C5100] bg-[#FFF3DC] inline-block px-3 py-1 rounded">
              مرحباً بك في سدنويا
            </p>
            <h1 className="text-[clamp(1.85rem,4vw,2.75rem)] font-bold text-[#1E293B] leading-[1.3]">
              دليلك المبسط لاختيار{' '}
              <span className="heading-highlight-amber">الهاتف المناسب</span> في السودان
            </h1>
            <p className="text-sm sm:text-base text-[#5B6B7F] max-w-xl leading-relaxed">
              دليل سوداني سريع وخفيف لمساعدة الزائر في السودان على فهم المواصفات ومقارنة الهواتف
              ومتابعة الأسعار التقريبية بالجنيه السوداني.
            </p>

            {/* Flat Search Bar */}
            <form onSubmit={handleSearchSubmit} className="relative max-w-xl">
              <label htmlFor="home-search" className="sr-only">
                ابحث عن هاتف أو شركة
              </label>
              <div className="flex items-stretch gap-2">
                <div className="relative flex-1">
                  <Search
                    className="w-4 h-4 text-[#5B6B7F] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="home-search"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="ابحث باسم الهاتف أو الشركة مثل Samsung أو Redmi..."
                    className="input-flat w-full pr-9 pl-3 py-2.5 text-sm placeholder:text-[#64748B]"
                  />
                </div>
                <button
                  type="submit"
                  className="btn-primary px-5 py-2.5 text-sm font-bold shrink-0 cursor-pointer"
                >
                  بحث
                </button>
              </div>

              {searchQuery.trim().length > 0 ? (
                <div
                  className="mt-1.5 card-flat p-1.5 text-right absolute left-0 right-0 z-20"
                  role="region"
                  aria-label="نتائج البحث السريع"
                >
                  {searchResults.length > 0 ? (
                    <ul className="divide-y divide-[#E2E8F0]">
                      {searchResults.map((p) => (
                        <li key={p.id}>
                          <Link
                            to={`/phones/${p.slug}`}
                            className="flex items-center justify-between gap-3 px-3 py-2.5 hover:bg-[#F4F6F9] rounded"
                          >
                            <span className="font-bold text-[#1E293B] font-latin text-sm">
                              {p.name}
                            </span>
                            <span className="text-xs text-[#0B3B60] shrink-0">عرض المواصفات</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="px-3 py-2.5 text-sm text-[#5B6B7F]">
                      لا توجد هواتف معتمدة مطابقة لعبارة «{searchQuery.trim()}».
                    </p>
                  )}
                </div>
              ) : null}
            </form>

            {/* Two flat buttons matching reference */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/recommend"
                className="btn-amber px-6 py-2.5 text-sm font-bold whitespace-nowrap"
              >
                رشّح لي هاتفاً
              </Link>
              <Link
                to="/compare"
                className="btn-outline px-6 py-2.5 text-sm font-bold whitespace-nowrap"
              >
                قارن الهواتف
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="border border-[#E2E8F0] rounded-lg overflow-hidden bg-[#F4F6F9] aspect-[16/10]">
              <img
                src="/src/assets/images/sudnoya_og_banner_1798268764563.jpg"
                alt="دليل سدنويا لاختيار الهواتف الذكية في السودان"
                width={640}
                height={400}
                className="w-full h-full object-cover"
                loading="eager"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Deep Navy Brand Strip — inspired by ribbon in reference */}
      <div className="bg-[#0B3B60] text-white border-y border-[#082D49]">
        <div className="sudnoya-container py-3 flex items-center gap-x-5 gap-y-2 overflow-x-auto no-scrollbar">
          {displayBrands.map((b, i) => (
            <div key={b.id} className="flex items-center gap-5 shrink-0">
              {i > 0 ? (
                <span className="text-[#F29C1F] font-bold select-none" aria-hidden="true">
                  +
                </span>
              ) : null}
              <Link
                to={`/brands?brand=${encodeURIComponent(b.slug)}`}
                className="text-sm font-bold text-white/95 hover:text-[#F29C1F] whitespace-nowrap font-latin"
              >
                {b.name}
              </Link>
            </div>
          ))}
        </div>
      </div>

      {/* Latest 20 Phones Horizontal Carousel — Light Gray Band */}
      <section className="bg-[#F4F6F9] border-b border-[#E2E8F0] py-10" aria-labelledby="latest-heading">
        <div className="sudnoya-container">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
            <div>
              <h2 id="latest-heading" className="text-2xl font-bold text-[#1E293B]">
                أحدث <span className="heading-highlight-navy">الهواتف</span>
              </h2>
              <p className="text-sm text-[#5B6B7F] mt-1.5">
                استعرض أحدث 20 هاتفاً معتمداً باستخدام الأسهم أو السحب الأفقي.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span
                className="bg-white border border-[#E2E8F0] rounded px-3 py-1.5 text-xs font-bold text-[#0B3B60] tabular-nums"
                aria-live="polite"
              >
                {latestPhones.length > 0
                  ? `${String(currentIndex + 1).padStart(2, '0')} / ${String(latestPhones.length).padStart(2, '0')}`
                  : '00 / 00'}
              </span>
              <button
                type="button"
                onClick={() => scrollCarousel('prev')}
                disabled={latestPhones.length === 0 || currentIndex === 0}
                aria-label="الهاتف السابق"
                className="w-9 h-9 rounded border border-[#CBD5E1] bg-white hover:border-[#0B3B60] flex items-center justify-center text-[#0B3B60] disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollCarousel('next')}
                disabled={latestPhones.length === 0 || currentIndex >= latestPhones.length - 1}
                aria-label="الهاتف التالي"
                className="w-9 h-9 rounded border border-[#CBD5E1] bg-white hover:border-[#0B3B60] flex items-center justify-center text-[#0B3B60] disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="card-flat p-4 h-[290px]">
                  <div className="bg-[#F4F6F9] border border-[#E2E8F0] rounded h-40 mb-3" />
                  <div className="h-3.5 bg-[#E2E8F0] rounded w-1/3 mb-2" />
                  <div className="h-4 bg-[#E2E8F0] rounded w-3/4" />
                </div>
              ))}
            </div>
          ) : latestPhones.length > 0 ? (
            <div
              ref={carouselRef}
              className="flex gap-4 overflow-x-auto snap-x snap-mandatory pb-2 no-scrollbar"
              tabIndex={0}
              aria-label="شريط أحدث الهواتف"
            >
              {latestPhones.map((phone) => (
                <div
                  key={phone.id}
                  data-carousel-card="true"
                  className="snap-start shrink-0 w-[82%] sm:w-[46%] lg:w-[24%]"
                >
                  <PhoneCard phone={phone} className="h-full" />
                </div>
              ))}
            </div>
          ) : (
            <div className="card-flat p-8 text-center">
              <p className="text-base font-bold text-[#0B3B60] mb-1.5">
                قائمة الهواتف قيد المراجعة والاعتماد
              </p>
              <p className="text-sm text-[#5B6B7F] max-w-lg mx-auto leading-relaxed">
                لا نعرض أي سعر أو مواصفة غير مؤكدة. ستظهر الهواتف هنا فور اعتمادها من الإدارة، ويمكنك
                حالياً تصفح الشركات وأدوات المقارنة والترشيح.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Most Requested — White Band */}
      <section className="bg-white py-10" aria-labelledby="featured-heading">
        <div className="sudnoya-container">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
            <div>
              <h2 id="featured-heading" className="text-2xl font-bold text-[#1E293B]">
                الأكثر <span className="heading-highlight-amber">طلباً</span>
              </h2>
              <p className="text-sm text-[#5B6B7F] mt-1.5">
                اختيارات مرتّبة يدوياً لأكثر الهواتف بحثاً واهتماماً في السودان.
              </p>
            </div>
            <Link
              to="/brands"
              className="text-sm font-bold text-[#0B3B60] hover:underline whitespace-nowrap"
            >
              عرض كل التصنيفات
            </Link>
          </div>

          {featuredPhones.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {featuredPhones.map((phone) => (
                <PhoneCard key={phone.id} phone={phone} />
              ))}
            </div>
          ) : (
            <div className="surface-muted p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
              <p className="text-sm text-[#5B6B7F] text-center sm:text-right">
                لم يتم تعيين هواتف في قسم «الأكثر طلباً» بعد. تظهر هنا الأجهزة التي يختارها المشرف
                ويرتبها يدوياً.
              </p>
              <Link
                to="/recommend"
                className="btn-primary px-5 py-2 text-sm font-bold whitespace-nowrap shrink-0"
              >
                جرّب رشّح لي هاتفاً
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Categories — Reference-style split selector (desktop) / accordion (mobile) */}
      <section
        className="bg-[#F4F6F9] border-y border-[#E2E8F0] py-10"
        aria-labelledby="categories-heading"
      >
        <div className="sudnoya-container">
          <div className="text-center mb-8">
            <h2 id="categories-heading" className="text-2xl font-bold text-[#1E293B]">
              تصفّح حسب <span className="heading-highlight-navy">التصنيف</span>
            </h2>
            <p className="text-sm text-[#5B6B7F] mt-2">
              اختر طريقة التصفح المناسبة للوصول السريع إلى الهاتف المطلوب.
            </p>
          </div>

          {/* Desktop split view matching reference */}
          <div className="hidden md:grid grid-cols-12 gap-5 items-start">
            <div className="col-span-4 flex flex-col gap-2.5">
              {categoryButtons.map(({ id, label, icon: Icon }) => {
                const active = activePanel === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setActivePanel(id)}
                    aria-pressed={active}
                    className={`w-full px-4 py-3.5 rounded-md border text-right flex items-center justify-between gap-3 cursor-pointer font-bold text-sm transition-colors ${
                      active
                        ? 'bg-[#0B3B60] text-white border-[#0B3B60]'
                        : 'bg-white text-[#1E293B] border-[#E2E8F0] hover:border-[#0B3B60]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{label}</span>
                    </span>
                    <ChevronLeft className="w-4 h-4 shrink-0" />
                  </button>
                );
              })}
            </div>

            <div className="col-span-8 card-flat p-5">
              {renderCategoryContent(activePanel)}
            </div>
          </div>

          {/* Mobile accordion view */}
          <div className="md:hidden flex flex-col gap-2.5">
            {categoryButtons.map(({ id, label, icon: Icon }) => {
              const active = activePanel === id;
              return (
                <div key={id} className="card-flat overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setActivePanel(id)}
                    aria-expanded={active}
                    className={`w-full px-4 py-3.5 text-right flex items-center justify-between gap-3 cursor-pointer font-bold text-sm ${
                      active ? 'bg-[#0B3B60] text-white' : 'bg-white text-[#1E293B]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{label}</span>
                    </span>
                    <ChevronDown className={`w-4 h-4 shrink-0 ${active ? 'rotate-180' : ''}`} />
                  </button>
                  {active ? <div className="p-4 border-t border-[#E2E8F0]">{renderCategoryContent(id)}</div> : null}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Supported Brands Strip — echoes "شركاؤنا" strip in reference */}
      <section className="bg-white py-10" aria-labelledby="brands-strip-heading">
        <div className="sudnoya-container">
          <div className="text-center mb-6">
            <h2 id="brands-strip-heading" className="text-xl font-bold text-[#1E293B]">
              الشركات <span className="heading-highlight-amber">المدعومة</span>
            </h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            {displayBrands.map((b) => (
              <Link
                key={b.id}
                to={`/brands?brand=${encodeURIComponent(b.slug)}`}
                className="card-flat-hover px-3 py-3.5 flex flex-col items-center justify-center gap-1.5 text-center min-h-[60px]"
              >
                {b.logoUrl ? (
                  <SmartImage
                    src={b.logoUrl}
                    alt={`شعار ${b.name}`}
                    className="w-7 h-7"
                    objectFit="contain"
                  />
                ) : null}
                <span className="font-latin font-bold text-[#0B3B60] text-sm whitespace-nowrap">
                  {b.name}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
