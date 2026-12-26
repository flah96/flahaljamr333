import { useMemo, useState } from 'react';
import { Download, RefreshCw } from 'lucide-react';
import { fetchUsdToSdgRate } from '../../lib/autoFetchService';
import { bulkUpdateExchangeRate } from '../../lib/firestoreService';
import { computePhoneSdgPrice, formatNumber, formatSdg, formatUsd } from '../../lib/format';
import type { Phone, SiteSettings } from '../../types';

interface Props {
  phones: Phone[];
  settings: SiteSettings;
  onChanged: () => Promise<void>;
  onNotify: (msg: string) => void;
}

export function AdminPricingTab({ phones, settings, onChanged, onNotify }: Props) {
  const [rateInput, setRateInput] = useState(
    settings.exchangeRate ? String(settings.exchangeRate) : '',
  );
  const [note, setNote] = useState('');
  const [updating, setUpdating] = useState(false);
  const [fetchingRate, setFetchingRate] = useState(false);
  const [fetchedSourceNote, setFetchedSourceNote] = useState('');

  const handleFetchRate = async () => {
    setFetchingRate(true);
    try {
      const res = await fetchUsdToSdgRate();
      setRateInput(String(res.rate));
      setNote('جلب تلقائي للسعر الرسمي العالمي');
      setFetchedSourceNote(`تم الجلب من ${res.provider} (${res.rate} ج.س) — يمكنك تعديله لسعر السوق قبل الاعتماد.`);
      onNotify(`تم جلب سعر الصرف الرسمي العالمي: ${res.rate} ج.س مقابل الدولار.`);
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'تعذر جلب سعر الصرف تلقائياً.');
    } finally {
      setFetchingRate(false);
    }
  };

  const parsedRate = useMemo(() => {
    const num = Number(rateInput.replace(/,/g, '').trim());
    return Number.isFinite(num) && num > 0 ? num : null;
  }, [rateInput]);

  const autoPhones = useMemo(
    () => phones.filter((p) => p.priceSource === 'auto' && p.usdPrice !== null && p.usdPrice > 0),
    [phones],
  );

  const handleBulkUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!parsedRate) {
      onNotify('يرجى إدخال سعر صرف صالح أكبر من صفر.');
      return;
    }
    setUpdating(true);
    try {
      const count = await bulkUpdateExchangeRate(
        parsedRate,
        phones,
        settings.contactEmail,
        settings.gaMeasurementId,
        settings.searchConsoleCode,
        note.trim(),
      );
      await onChanged();
      setNote('');
      onNotify(`تم تحديث سعر الصرف وتسجيل التاريخ لعدد ${count} هاتف تلقائي.`);
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'تعذر تنفيذ التحديث الجماعي.');
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="space-y-5">
      <form onSubmit={handleBulkUpdate} className="card-flat p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-[#1E293B]">تحديث سعر الصرف الجماعي</h3>
            <p className="text-sm text-[#5B6B7F] mt-1">
              يُضرب سعر الصرف في سعر الدولار لكل الهواتف المضبوطة على «محسوب تلقائياً»، ويُسجّل إدخال
              جديد في سجل الأسعار دون المساس بالهواتف المسعّرة يدوياً.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleFetchRate()}
            disabled={fetchingRate}
            className="btn-amber px-4 py-2 text-xs sm:text-sm font-bold gap-2 cursor-pointer disabled:opacity-50 shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>{fetchingRate ? 'جارٍ الجلب...' : 'جلب سعر الصرف العالمي اليوم'}</span>
          </button>
        </div>

        {fetchedSourceNote ? (
          <p className="bg-[#FFF3DC] border border-[#F29C1F]/40 rounded px-3.5 py-2 text-xs text-[#8C5100] font-medium">
            {fetchedSourceNote}
          </p>
        ) : null}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="space-y-1.5">
            <span className="text-xs font-bold text-[#5B6B7F]">
              سعر الصرف الجديد (كم جنيه سوداني مقابل 1 دولار)
            </span>
            <input
              type="number"
              required
              min="1"
              step="any"
              value={rateInput}
              onChange={(e) => setRateInput(e.target.value)}
              placeholder="مثال: 2600"
              className="input-flat w-full px-3.5 py-2.5 text-base font-bold tabular-nums"
            />
          </label>
          <label className="space-y-1.5">
            <span className="text-xs font-bold text-[#5B6B7F]">ملاحظة التحديث (اختياري)</span>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="مثال: مراجعة أسبوعية لسعر الصرف"
              className="input-flat w-full px-3.5 py-2.5 text-sm"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-[#5B6B7F] tabular-nums">
            سعر الصرف الحالي:{' '}
            {settings.exchangeRate ? `${formatNumber(settings.exchangeRate)} ج.س` : 'غير محدد'}
            <span aria-hidden="true" className="mx-2">·</span>
            عدد الهواتف المتأثرة: {autoPhones.length}
          </span>
          <button
            type="submit"
            disabled={updating || !parsedRate}
            className="btn-primary px-5 py-2.5 text-sm font-bold gap-2 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${updating ? 'animate-spin' : ''}`} />
            <span>{updating ? 'جارٍ التحديث...' : 'اعتماد التحديث الجماعي'}</span>
          </button>
        </div>
      </form>

      <div className="card-flat p-5 sm:p-6 space-y-3">
        <h4 className="text-base font-bold text-[#1E293B]">معاينة الأسعار قبل التحديث</h4>
        {autoPhones.length > 0 ? (
          <div className="overflow-x-auto border border-[#E2E8F0] rounded-md">
            <table className="w-full text-right text-sm">
              <thead className="bg-[#0B3B60] text-white text-xs">
                <tr>
                  <th className="px-3 py-2.5 font-bold">الهاتف</th>
                  <th className="px-3 py-2.5 font-bold">الدولار</th>
                  <th className="px-3 py-2.5 font-bold">السعر الحالي</th>
                  <th className="px-3 py-2.5 font-bold">بعد التحديث</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {autoPhones.map((p, idx) => (
                  <tr key={p.id} className={idx % 2 === 0 ? 'bg-white' : 'bg-[#F4F6F9]'}>
                    <td className="px-3 py-2.5 font-latin font-bold">{p.name}</td>
                    <td className="px-3 py-2.5 tabular-nums">{formatUsd(p.usdPrice)}</td>
                    <td className="px-3 py-2.5 tabular-nums text-[#5B6B7F]">
                      {formatSdg(computePhoneSdgPrice(p, settings.exchangeRate))}
                    </td>
                    <td className="px-3 py-2.5 tabular-nums font-bold text-[#0B3B60]">
                      {parsedRate && p.usdPrice ? formatSdg(p.usdPrice * parsedRate) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-[#5B6B7F]">
            لا توجد هواتف مضبوطة على التسعير التلقائي (دولار × سعر الصرف) بعد. عدّل الهاتف واختر
            مصدر السعر «محسوب».
          </p>
        )}
      </div>
    </div>
  );
}
