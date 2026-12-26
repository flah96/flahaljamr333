import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Trash2, X } from 'lucide-react';
import { SeoHead } from '../components/SeoHead';
import { SmartImage } from '../components/SmartImage';
import { useCatalog } from '../context/CatalogContext';
import { useCompare } from '../context/CompareContext';
import { FALLBACK_PHONE_IMAGE, SPEC_LABELS } from '../lib/constants';
import { computePhoneSdgPrice, formatSdg } from '../lib/format';

export function ComparePage() {
  const { phones, settings, getBrandById } = useCatalog();
  const { compareIds, addCompare, removeCompare, clearCompare } = useCompare();
  const [onlyDiff, setOnlyDiff] = useState(false);

  const selectedPhones = useMemo(
    () =>
      compareIds
        .map((id) => phones.find((p) => p.id === id))
        .filter((p): p is NonNullable<typeof p> => Boolean(p))
        .slice(0, 3),
    [compareIds, phones],
  );

  const availablePhones = useMemo(
    () => phones.filter((p) => !compareIds.includes(p.id)),
    [phones, compareIds],
  );

  const displayedSpecs = useMemo(() => {
    if (!onlyDiff || selectedPhones.length < 2) return SPEC_LABELS;
    return SPEC_LABELS.filter(({ key }) => {
      const vals = selectedPhones.map((p) => (p.specs[key] || '').trim().toLowerCase());
      return new Set(vals).size > 1;
    });
  }, [onlyDiff, selectedPhones]);

  return (
    <>
      <SeoHead
        title="مقارنة الهواتف (حتى 3 أجهزة)"
        description="قارن مواصفات حتى 3 هواتف جنباً إلى جنب مع السعر التقريبي بالجنيه السوداني وإبراز الفروقات."
      />

      <div className="bg-[#F4F6F9] border-b border-[#E2E8F0] py-8">
        <div className="sudnoya-container flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <nav aria-label="مسار التنقل" className="text-xs text-[#5B6B7F] mb-2 flex items-center gap-2">
              <Link to="/" className="hover:text-[#0B3B60]">الرئيسية</Link>
              <span aria-hidden="true">/</span>
              <span className="text-[#1E293B] font-medium">المقارنة</span>
            </nav>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#1E293B]">
              مقارنة <span className="heading-highlight-navy">الهواتف</span>
            </h1>
            <p className="text-sm text-[#5B6B7F] mt-1.5">
              اختر حتى 3 هواتف معتمدة لمقارنة المواصفات والأسعار التقريبية جنباً إلى جنب.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {selectedPhones.length >= 2 ? (
              <button
                type="button"
                onClick={() => setOnlyDiff((v) => !v)}
                aria-pressed={onlyDiff}
                className={`px-4 py-2 text-xs sm:text-sm font-bold cursor-pointer ${
                  onlyDiff ? 'btn-primary' : 'btn-outline'
                }`}
              >
                {onlyDiff ? 'عرض كل المواصفات' : 'إظهار الفروقات فقط'}
              </button>
            ) : null}
            {selectedPhones.length > 0 ? (
              <button
                type="button"
                onClick={clearCompare}
                className="btn-outline px-4 py-2 text-xs sm:text-sm font-bold text-[#B42318] gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                مسح القائمة
              </button>
            ) : null}
          </div>
        </div>
      </div>

      <div className="sudnoya-container py-8 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[0, 1, 2].map((slot) => {
            const phone = selectedPhones[slot];
            if (phone) {
              const brand = getBrandById(phone.brandId);
              const sdg = computePhoneSdgPrice(phone, settings.exchangeRate);
              return (
                <div
                  key={phone.id}
                  className="card-flat p-4 flex flex-col gap-3 relative"
                >
                  <button
                    type="button"
                    onClick={() => removeCompare(phone.id)}
                    aria-label={`إزالة ${phone.name}`}
                    className="absolute top-2.5 left-2.5 w-8 h-8 rounded bg-white border border-[#CBD5E1] flex items-center justify-center text-[#1E293B] hover:border-[#B42318] hover:text-[#B42318] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                  <div className="rounded border border-[#E2E8F0] overflow-hidden aspect-[4/3] bg-[#F4F6F9]">
                    <SmartImage
                      src={phone.images[0] || FALLBACK_PHONE_IMAGE}
                      alt={phone.imageAlt || phone.name}
                      className="w-full h-full"
                    />
                  </div>
                  <div>
                    <p className="text-xs text-[#5B6B7F]">{brand?.nameAr || ''}</p>
                    <Link
                      to={`/phones/${phone.slug}`}
                      className="font-bold text-[#1E293B] hover:text-[#0B3B60] font-latin text-base"
                    >
                      {phone.name}
                    </Link>
                    <p className="text-sm font-bold text-[#0B3B60] tabular-nums mt-1">
                      {formatSdg(sdg)}
                    </p>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={slot}
                className="surface-muted p-5 flex flex-col items-center justify-center gap-3 min-h-[200px] text-center"
              >
                <Plus className="w-5 h-5 text-[#5B6B7F]" />
                <p className="text-sm font-bold text-[#1E293B]">خانة مقارنة #{slot + 1}</p>
                {availablePhones.length > 0 ? (
                  <select
                    aria-label={`اختر هاتفاً للخانة ${slot + 1}`}
                    defaultValue=""
                    onChange={(e) => {
                      if (e.target.value) addCompare(e.target.value);
                    }}
                    className="input-flat w-full px-3 py-2 text-sm cursor-pointer"
                  >
                    <option value="">اختر هاتفاً...</option>
                    {availablePhones.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="text-xs text-[#5B6B7F]">
                    {phones.length === 0 ? 'لا توجد هواتف معتمدة بعد.' : 'تم اختيار جميع الهواتف المتاحة.'}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {selectedPhones.length > 0 ? (
          <div className="overflow-x-auto border border-[#E2E8F0] rounded-md">
            <table className="w-full min-w-[540px] text-right text-sm">
              <thead className="bg-[#0B3B60] text-white">
                <tr>
                  <th className="w-40 px-4 py-3 text-xs font-bold">المواصفة</th>
                  {selectedPhones.map((p) => (
                    <th key={p.id} className="px-4 py-3 text-sm font-bold font-latin text-right">
                      {p.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                <tr className="bg-[#FFF3DC]">
                  <td className="px-4 py-3 text-xs font-bold text-[#8C5100]">
                    السعر التقريبي
                  </td>
                  {selectedPhones.map((p) => (
                    <td
                      key={p.id}
                      className="px-4 py-3 text-sm font-bold text-[#0B3B60] tabular-nums"
                    >
                      {formatSdg(computePhoneSdgPrice(p, settings.exchangeRate))}
                    </td>
                  ))}
                </tr>
                {displayedSpecs.map(({ key, label }, idx) => (
                  <tr key={key} className={idx % 2 === 0 ? 'bg-white' : 'bg-[#F4F6F9]'}>
                    <td className="px-4 py-3 text-xs font-bold text-[#5B6B7F]">{label}</td>
                    {selectedPhones.map((p) => (
                      <td key={p.id} className="px-4 py-3 text-sm text-[#1E293B] tabular-nums">
                        {p.specs[key] || 'غير محدد'}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-center text-sm text-[#5B6B7F] py-4">
            أضف هاتفين أو ثلاثة أعلاه لعرض جدول المقارنة التفصيلي.
          </p>
        )}
      </div>
    </>
  );
}
