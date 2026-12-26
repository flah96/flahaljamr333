import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { PhoneCard } from '../components/PhoneCard';
import { SeoHead } from '../components/SeoHead';
import { SmartImage } from '../components/SmartImage';
import { useCatalog } from '../context/CatalogContext';
import { PRICE_TIERS, USAGE_LABELS } from '../lib/constants';
import { computePhoneSdgPrice } from '../lib/format';
import { INITIAL_BRANDS } from '../lib/initialCatalog';
import type { UsageTag } from '../types';

export function BrandsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { phones, brands, settings, loading } = useCatalog();

  const selectedBrandSlug = searchParams.get('brand') || '';
  const selectedUsage = (searchParams.get('usage') || '') as UsageTag | '';
  const selectedTierId = searchParams.get('tier') || '';
  const searchQuery = searchParams.get('q') || '';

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

  const activeBrand = displayBrands.find((b) => b.slug === selectedBrandSlug);
  const activeTier = PRICE_TIERS.find((t) => t.id === selectedTierId);

  const updateFilter = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next);
  };

  const clearFilters = () => setSearchParams(new URLSearchParams());

  const filteredPhones = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return phones.filter((p) => {
      if (activeBrand && p.brandId !== activeBrand.id) return false;
      if (selectedUsage && !p.usageTags.includes(selectedUsage)) return false;

      if (activeTier) {
        let approxUsd = p.usdPrice;
        if ((approxUsd === null || approxUsd <= 0) && settings.exchangeRate) {
          const sdg = computePhoneSdgPrice(p, settings.exchangeRate);
          if (sdg) approxUsd = sdg / settings.exchangeRate;
        }
        if (approxUsd === null || approxUsd <= 0) return false;
        if (approxUsd < activeTier.minUsd) return false;
        if (activeTier.maxUsd !== null && approxUsd > activeTier.maxUsd) return false;
      }

      if (q) {
        const b = displayBrands.find((br) => br.id === p.brandId);
        const match =
          p.name.toLowerCase().includes(q) ||
          p.modelCode.toLowerCase().includes(q) ||
          b?.name.toLowerCase().includes(q) ||
          b?.nameAr.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [phones, activeBrand, selectedUsage, activeTier, searchQuery, settings.exchangeRate, displayBrands]);

  const hasFilters = Boolean(selectedBrandSlug || selectedUsage || selectedTierId || searchQuery);

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'الرئيسية', item: `${window.location.origin}/` },
      { '@type': 'ListItem', position: 2, name: 'التصنيفات والشركات', item: `${window.location.origin}/brands` },
    ],
  };

  return (
    <>
      <SeoHead
        title={activeBrand ? `هواتف ${activeBrand.nameAr}` : 'تصنيفات الهواتف والشركات'}
        description="تصفح الهواتف حسب الشركة والشركة الأم أو الفئة السعرية أو نوع الاستخدام (كاميرا، ألعاب، بطارية)."
        jsonLd={breadcrumbSchema}
      />

      <div className="bg-[#F4F6F9] border-b border-[#E2E8F0] py-8">
        <div className="sudnoya-container">
          <nav aria-label="مسار التنقل" className="text-xs text-[#5B6B7F] mb-2 flex items-center gap-2">
            <Link to="/" className="hover:text-[#0B3B60]">الرئيسية</Link>
            <span aria-hidden="true">/</span>
            <span className="text-[#1E293B] font-medium">التصنيفات والشركات</span>
          </nav>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1E293B] mb-2">
            تصنيفات <span className="heading-highlight-navy">الهواتف والشركات</span>
          </h1>
          <p className="text-sm text-[#5B6B7F] max-w-2xl leading-relaxed">
            صفِّ الهواتف حسب الشركة مع عرض شعارها والشركة الأم، أو حسب الميزانية والاستخدام اليومي.
          </p>

          <div className="mt-5 flex flex-col sm:flex-row gap-2.5 max-w-2xl">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#5B6B7F] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => updateFilter('q', e.target.value)}
                placeholder="ابحث باسم الهاتف أو الموديل..."
                aria-label="ابحث في التصنيفات"
                className="input-flat w-full pr-9 pl-3 py-2 text-sm"
              />
            </div>
            {hasFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="btn-outline px-4 py-2 text-sm font-bold gap-1.5 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
                مسح التصفية
              </button>
            ) : null}
          </div>
        </div>
      </div>

      <div className="sudnoya-container py-8 space-y-6">
        <section aria-label="تصفية حسب الشركة">
          <h2 className="text-base font-bold text-[#1E293B] mb-3">الشركات</h2>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => updateFilter('brand', '')}
              aria-pressed={!selectedBrandSlug}
              className={`px-4 py-2 text-sm font-bold cursor-pointer ${
                !selectedBrandSlug ? 'btn-primary' : 'btn-outline'
              }`}
            >
              الكل
            </button>
            {displayBrands.map((b) => {
              const active = selectedBrandSlug === b.slug;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => updateFilter('brand', active ? '' : b.slug)}
                  aria-pressed={active}
                  className={`px-4 py-2 text-sm font-bold cursor-pointer gap-2 ${
                    active ? 'btn-primary' : 'btn-outline'
                  }`}
                >
                  {b.logoUrl ? (
                    <SmartImage
                      src={b.logoUrl}
                      alt={b.name}
                      className="w-4 h-4"
                      objectFit="contain"
                    />
                  ) : null}
                  <span className="font-latin">{b.name}</span>
                </button>
              );
            })}
          </div>

          {activeBrand ? (
            <div className="mt-4 surface-muted p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                {activeBrand.logoUrl ? (
                  <SmartImage
                    src={activeBrand.logoUrl}
                    alt={`شعار ${activeBrand.name}`}
                    className="w-11 h-11 rounded border border-[#E2E8F0] bg-white p-1"
                    objectFit="contain"
                  />
                ) : null}
                <div>
                  <h3 className="text-base font-bold text-[#1E293B]">
                    {activeBrand.nameAr}{' '}
                    <span className="font-latin font-normal text-[#5B6B7F] text-sm">
                      ({activeBrand.name})
                    </span>
                  </h3>
                  {activeBrand.parentCompanyName ? (
                    <p className="text-xs text-[#5B6B7F] mt-0.5">
                      الشركة الأم: {activeBrand.parentCompanyName}
                    </p>
                  ) : null}
                </div>
              </div>
              {activeBrand.description ? (
                <p className="text-xs text-[#5B6B7F] max-w-md">{activeBrand.description}</p>
              ) : null}
            </div>
          ) : null}
        </section>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="card-flat p-4">
            <h2 className="text-sm font-bold text-[#1E293B] mb-2.5">حسب الاستخدام</h2>
            <div className="flex flex-wrap gap-2">
              {(['camera', 'gaming', 'battery', 'daily'] as UsageTag[]).map((tag) => {
                const active = selectedUsage === tag;
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => updateFilter('usage', active ? '' : tag)}
                    aria-pressed={active}
                    className={`px-3.5 py-1.5 text-xs sm:text-sm font-bold cursor-pointer ${
                      active ? 'btn-primary' : 'btn-outline'
                    }`}
                  >
                    {USAGE_LABELS[tag]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="card-flat p-4">
            <h2 className="text-sm font-bold text-[#1E293B] mb-2.5">حسب الفئة السعرية</h2>
            <div className="flex flex-wrap gap-2">
              {PRICE_TIERS.map((tier) => {
                const active = selectedTierId === tier.id;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => updateFilter('tier', active ? '' : tier.id)}
                    aria-pressed={active}
                    className={`px-3.5 py-1.5 text-xs sm:text-sm font-bold cursor-pointer ${
                      active ? 'btn-primary' : 'btn-outline'
                    }`}
                  >
                    {tier.label}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        <section aria-live="polite">
          <h2 className="text-lg font-bold text-[#1E293B] mb-4">
            النتائج{' '}
            <span className="text-sm font-normal text-[#5B6B7F] tabular-nums">
              ({filteredPhones.length})
            </span>
          </h2>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3].map((n) => (
                <div key={n} className="card-flat p-4 h-[280px]" />
              ))}
            </div>
          ) : filteredPhones.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredPhones.map((phone) => (
                <PhoneCard key={phone.id} phone={phone} />
              ))}
            </div>
          ) : (
            <div className="surface-muted p-8 text-center">
              <p className="text-base font-bold text-[#0B3B60] mb-1.5">لا توجد نتائج مطابقة حالياً</p>
              <p className="text-sm text-[#5B6B7F] max-w-md mx-auto">
                قد تكون الهواتف في هذا التصنيف قيد المراجعة كمسودات، أو جرّب إزالة بعض عوامل التصفية.
              </p>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
