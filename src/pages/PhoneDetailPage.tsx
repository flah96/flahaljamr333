import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Check, History, Scale, ThumbsDown, ThumbsUp } from 'lucide-react';
import { PhoneCard } from '../components/PhoneCard';
import { SeoHead } from '../components/SeoHead';
import { SmartImage } from '../components/SmartImage';
import { useCatalog } from '../context/CatalogContext';
import { useCompare } from '../context/CompareContext';
import { FALLBACK_PHONE_IMAGE, SPEC_LABELS, USAGE_LABELS } from '../lib/constants';
import { fetchPriceHistory } from '../lib/firestoreService';
import {
  computePhoneSdgPrice,
  formatArabicDate,
  formatNumber,
  formatSdg,
  formatUsd,
} from '../lib/format';
import type { PriceHistoryEntry } from '../types';

export function PhoneDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { phones, settings, loading, getPhoneBySlug, getBrandById, getPhoneById } = useCatalog();
  const { isInCompare, toggleCompare } = useCompare();

  const phone = slug ? getPhoneBySlug(slug) : undefined;
  const brand = phone ? getBrandById(phone.brandId) : undefined;

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [priceHistory, setPriceHistory] = useState<PriceHistoryEntry[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  useEffect(() => {
    setActiveImageIdx(0);
  }, [slug]);

  useEffect(() => {
    if (!phone) {
      setPriceHistory([]);
      return;
    }
    let active = true;
    setHistoryLoading(true);
    fetchPriceHistory(phone.id)
      .then((entries) => {
        if (active) setPriceHistory(entries);
      })
      .catch(() => {
        if (active) setPriceHistory([]);
      })
      .finally(() => {
        if (active) setHistoryLoading(false);
      });
    return () => {
      active = false;
    };
  }, [phone]);

  const alternatives = useMemo(() => {
    if (!phone) return [];
    const manualAlts = phone.alternativePhoneIds
      .map((id) => getPhoneById(id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p && p.id !== phone.id));
    if (manualAlts.length > 0) return manualAlts.slice(0, 3);
    return phones
      .filter(
        (p) =>
          p.id !== phone.id &&
          (p.brandId === phone.brandId ||
            p.usageTags.some((tag) => phone.usageTags.includes(tag))),
      )
      .slice(0, 3);
  }, [phone, phones, getPhoneById]);

  if (loading) {
    return (
      <div className="sudnoya-container py-10">
        <div className="card-flat p-8 h-[420px]" />
      </div>
    );
  }

  if (!phone) {
    return (
      <>
        <SeoHead
          title="الهاتف غير موجود"
          description="الصفحة المطلوبة غير متوفرة أو لا يزال الهاتف قيد المراجعة."
          noIndex
        />
        <div className="sudnoya-container py-14">
          <div className="card-flat p-8 text-center max-w-lg mx-auto">
            <h1 className="text-2xl font-bold text-[#0B3B60] mb-2">الهاتف غير متوفر حالياً</h1>
            <p className="text-sm text-[#5B6B7F] mb-5">
              قد يكون الرابط غير صحيح أو لم يُعتمد هذا الهاتف للنشر بعد.
            </p>
            <Link to="/brands" className="btn-primary px-6 py-2.5 text-sm font-bold">
              تصفح التصنيفات
            </Link>
          </div>
        </div>
      </>
    );
  }

  const sdgPrice = computePhoneSdgPrice(phone, settings.exchangeRate);
  const images = phone.images.length > 0 ? phone.images : [FALLBACK_PHONE_IMAGE];
  const currentImage = images[activeImageIdx] || FALLBACK_PHONE_IMAGE;
  const compared = isInCompare(phone.id);

  /* Product Schema strictly WITHOUT offers, price, or selling signals */
  const productSchema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: phone.name,
    brand: brand ? { '@type': 'Brand', name: brand.name } : undefined,
    model: phone.modelCode || undefined,
    description: phone.summary || `مواصفات هاتف ${phone.name} وسعره التقريبي في السودان.`,
    image: phone.images.length > 0 ? phone.images : undefined,
    category: 'Smartphones',
    url: `${window.location.origin}/phones/${phone.slug}`,
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'الرئيسية', item: `${window.location.origin}/` },
      { '@type': 'ListItem', position: 2, name: brand?.nameAr || 'التصنيفات', item: `${window.location.origin}/brands${brand ? `?brand=${brand.slug}` : ''}` },
      { '@type': 'ListItem', position: 3, name: phone.name, item: `${window.location.origin}/phones/${phone.slug}` },
    ],
  };

  return (
    <>
      <SeoHead
        title={`${phone.name} — المواصفات والسعر التقريبي في السودان`}
        description={
          phone.summary ||
          `تعرّف على مواصفات ${phone.name} الكاملة، المميزات والعيوب، والسعر التقريبي بالجنيه السوداني وتاريخ التحديث.`
        }
        image={phone.images[0] || FALLBACK_PHONE_IMAGE}
        jsonLd={[productSchema, breadcrumbSchema]}
      />

      <div className="sudnoya-container py-8 space-y-6">
        <article className="card-flat p-5 sm:p-7">
          <nav aria-label="مسار التنقل" className="text-xs text-[#5B6B7F] mb-4 flex flex-wrap items-center gap-2">
            <Link to="/" className="hover:text-[#0B3B60]">الرئيسية</Link>
            <span aria-hidden="true">/</span>
            <Link to={brand ? `/brands?brand=${brand.slug}` : '/brands'} className="hover:text-[#0B3B60]">
              {brand?.nameAr || 'التصنيفات'}
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-[#1E293B] font-medium font-latin">{phone.name}</span>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
            <div className="lg:col-span-5 space-y-2.5">
              <div className="bg-[#F4F6F9] border border-[#E2E8F0] rounded-md overflow-hidden aspect-[4/3]">
                <SmartImage
                  src={currentImage}
                  alt={phone.imageAlt || phone.name}
                  fallbackSrc={FALLBACK_PHONE_IMAGE}
                  className="w-full h-full"
                  loading="eager"
                />
              </div>
              {images.length > 1 ? (
                <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                  {images.map((img, idx) => (
                    <button
                      key={`${img}-${idx}`}
                      type="button"
                      onClick={() => setActiveImageIdx(idx)}
                      aria-label={`عرض الصورة رقم ${idx + 1}`}
                      className={`w-16 h-12 shrink-0 rounded border overflow-hidden cursor-pointer ${
                        idx === activeImageIdx ? 'border-[#0B3B60] ring-1 ring-[#0B3B60]' : 'border-[#E2E8F0] opacity-75'
                      }`}
                    >
                      <SmartImage
                        src={img}
                        alt={`${phone.name} — ${idx + 1}`}
                        fallbackSrc={FALLBACK_PHONE_IMAGE}
                        className="w-full h-full"
                      />
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="lg:col-span-7 space-y-4">
              <div className="text-xs text-[#5B6B7F] flex flex-wrap items-center gap-2">
                {brand ? (
                  <Link
                    to={`/brands?brand=${brand.slug}`}
                    className="font-bold text-[#0B3B60] hover:underline"
                  >
                    {brand.nameAr} ({brand.name})
                  </Link>
                ) : null}
                {phone.modelCode ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-latin tabular-nums">{phone.modelCode}</span>
                  </>
                ) : null}
                {phone.releaseYear ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{phone.releaseYear}</span>
                  </>
                ) : null}
              </div>

              <h1 className="text-2xl sm:text-3xl font-bold text-[#1E293B] font-latin leading-tight">
                {phone.name}
              </h1>

              {phone.usageTags.length > 0 ? (
                <div className="text-xs text-[#5B6B7F] flex flex-wrap items-center gap-2">
                  <span>مناسب لـ:</span>
                  {phone.usageTags.map((tag, i) => (
                    <span key={tag} className="inline-flex items-center gap-2">
                      {i > 0 ? <span aria-hidden="true">·</span> : null}
                      <Link
                        to={`/brands?usage=${tag}`}
                        className="text-[#0B3B60] font-bold hover:underline"
                      >
                        {USAGE_LABELS[tag]}
                      </Link>
                    </span>
                  ))}
                </div>
              ) : null}

              {phone.summary ? (
                <p className="text-sm sm:text-base text-[#334155] leading-relaxed">{phone.summary}</p>
              ) : null}

              <div className="surface-muted p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <span className="text-xs text-[#5B6B7F] block mb-1">
                    السعر التقريبي بالجنيه السوداني (للمعلومة فقط)
                  </span>
                  <div className="text-2xl font-bold text-[#0B3B60] tabular-nums">
                    {formatSdg(sdgPrice)}
                  </div>
                  <div className="text-xs text-[#5B6B7F] mt-1 flex flex-wrap items-center gap-2 tabular-nums">
                    {phone.priceSource === 'auto' && phone.usdPrice ? (
                      <span>
                        محسوب من {formatUsd(phone.usdPrice)}
                        {settings.exchangeRate
                          ? ` × ${formatNumber(settings.exchangeRate)} ج.س`
                          : ' (بانتظار تحديد سعر الصرف)'}
                      </span>
                    ) : phone.priceSource === 'manual' ? (
                      <span>سعر مدخل يدوياً</span>
                    ) : (
                      <span>لم يُضف السعر بعد</span>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>
                      آخر تحديث: {formatArabicDate(phone.priceUpdatedAt || phone.updatedAt)}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => toggleCompare(phone.id)}
                  aria-pressed={compared}
                  className={`px-5 py-2.5 text-sm font-bold gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
                    compared ? 'btn-primary' : 'btn-outline'
                  }`}
                >
                  {compared ? <Check className="w-4 h-4" /> : <Scale className="w-4 h-4" />}
                  <span>{compared ? 'مضاف للمقارنة' : 'أضف للمقارنة'}</span>
                </button>
              </div>
            </div>
          </div>
        </article>

        {/* Full Specs Table */}
        <section className="card-flat p-5 sm:p-6" aria-labelledby="specs-heading">
          <h2 id="specs-heading" className="text-xl font-bold text-[#1E293B] mb-4">
            المواصفات <span className="heading-highlight-navy">الكاملة</span>
          </h2>
          <div className="border border-[#E2E8F0] rounded-md overflow-hidden divide-y divide-[#E2E8F0]">
            {SPEC_LABELS.map(({ key, label }, idx) => (
              <div
                key={key}
                className={`grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4 px-4 py-3 text-sm ${
                  idx % 2 === 0 ? 'bg-white' : 'bg-[#F4F6F9]'
                }`}
              >
                <dt className="font-bold text-[#5B6B7F]">{label}</dt>
                <dd className="sm:col-span-2 font-medium text-[#1E293B] tabular-nums">
                  {phone.specs[key] || 'غير محدد'}
                </dd>
              </div>
            ))}
          </div>
        </section>

        {/* Pros & Cons */}
        {phone.pros.length > 0 || phone.cons.length > 0 ? (
          <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="card-flat p-5">
              <h2 className="text-lg font-bold text-[#1E293B] mb-3 flex items-center gap-2">
                <ThumbsUp className="w-4 h-4 text-[#0B3B60]" />
                <span>المميزات</span>
              </h2>
              {phone.pros.length > 0 ? (
                <ul className="space-y-2 text-sm text-[#1E293B] list-disc pr-5">
                  {phone.pros.map((item, idx) => (
                    <li key={idx} className="leading-relaxed">
                      {item}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-[#5B6B7F]">لم تُضف مميزات بعد.</p>
              )}
            </div>

            <div className="card-flat p-5">
              <h2 className="text-lg font-bold text-[#1E293B] mb-3 flex items-center gap-2">
                <ThumbsDown className="w-4 h-4 text-[#B42318]" />
                <span>العيوب</span>
              </h2>
              {phone.cons.length > 0 ? (
                <ul className="space-y-2 text-sm text-[#1E293B] list-disc pr-5">
                  {phone.cons.map((item, idx) => (
                    <li key={idx} className="leading-relaxed">
                      {item}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-[#5B6B7F]">لم تُضف عيوب بعد.</p>
              )}
            </div>
          </section>
        ) : null}

        {/* Price History Log */}
        <section className="card-flat p-5 sm:p-6" aria-labelledby="history-heading">
          <h2 id="history-heading" className="text-lg font-bold text-[#1E293B] mb-3 flex items-center gap-2">
            <History className="w-4 h-4 text-[#0B3B60]" />
            <span>سجل تغيّر السعر التقريبي</span>
          </h2>
          {historyLoading ? (
            <p className="text-sm text-[#5B6B7F]">جارٍ تحميل سجل الأسعار...</p>
          ) : priceHistory.length > 0 ? (
            <div className="overflow-x-auto border border-[#E2E8F0] rounded-md">
              <table className="w-full text-right text-sm">
                <thead className="bg-[#0B3B60] text-white text-xs">
                  <tr>
                    <th className="px-4 py-2.5 font-bold">التاريخ</th>
                    <th className="px-4 py-2.5 font-bold">السعر بالجنيه</th>
                    <th className="px-4 py-2.5 font-bold">المصدر</th>
                    <th className="px-4 py-2.5 font-bold">سعر الصرف</th>
                    <th className="px-4 py-2.5 font-bold">ملاحظة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {priceHistory.map((entry, idx) => (
                    <tr key={entry.id} className={idx % 2 === 0 ? 'bg-white' : 'bg-[#F4F6F9]'}>
                      <td className="px-4 py-2.5 whitespace-nowrap tabular-nums">
                        {formatArabicDate(entry.recordedAt)}
                      </td>
                      <td className="px-4 py-2.5 font-bold text-[#0B3B60] whitespace-nowrap tabular-nums">
                        {formatSdg(entry.computedSdgPrice)}
                      </td>
                      <td className="px-4 py-2.5 text-[#5B6B7F] whitespace-nowrap">
                        {entry.priceSource === 'manual'
                          ? 'يدوي'
                          : entry.priceSource === 'auto'
                            ? `محسوب (${formatUsd(entry.usdPrice)})`
                            : 'غير محدد'}
                      </td>
                      <td className="px-4 py-2.5 text-[#5B6B7F] whitespace-nowrap tabular-nums">
                        {entry.exchangeRate ? formatNumber(entry.exchangeRate) : '—'}
                      </td>
                      <td className="px-4 py-2.5 text-[#5B6B7F]">
                        {entry.note || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-[#5B6B7F]">لا توجد تحديثات مسجلة في سجل الأسعار حتى الآن.</p>
          )}
        </section>

        {/* Alternatives */}
        {alternatives.length > 0 ? (
          <section aria-labelledby="alternatives-heading">
            <h2 id="alternatives-heading" className="text-xl font-bold text-[#1E293B] mb-4">
              بدائل <span className="heading-highlight-amber">مقترحة</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {alternatives.map((alt) => (
                <PhoneCard key={alt.id} phone={alt} />
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </>
  );
}
