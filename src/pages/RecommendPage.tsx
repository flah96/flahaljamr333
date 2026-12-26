import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BatteryCharging, Camera, Gamepad2, Smartphone } from 'lucide-react';
import { PhoneCard } from '../components/PhoneCard';
import { SeoHead } from '../components/SeoHead';
import { useCatalog } from '../context/CatalogContext';
import { USAGE_DESCRIPTIONS, USAGE_LABELS } from '../lib/constants';
import { computePhoneSdgPrice, formatNumber, formatSdg } from '../lib/format';
import type { UsageTag } from '../types';

const USAGE_OPTIONS: { id: UsageTag; icon: typeof Camera }[] = [
  { id: 'camera', icon: Camera },
  { id: 'gaming', icon: Gamepad2 },
  { id: 'battery', icon: BatteryCharging },
  { id: 'daily', icon: Smartphone },
];

export function RecommendPage() {
  const { phones, settings } = useCatalog();
  const [selectedUsage, setSelectedUsage] = useState<UsageTag>('daily');
  const [budgetUnit, setBudgetUnit] = useState<'sdg' | 'usd'>(
    settings.exchangeRate ? 'sdg' : 'usd',
  );
  const [budgetValue, setBudgetValue] = useState<string>('');

  const numericBudget = useMemo(() => {
    const cleaned = Number(budgetValue.replace(/,/g, '').trim());
    return Number.isFinite(cleaned) && cleaned > 0 ? cleaned : null;
  }, [budgetValue]);

  const maxSdgBudget = useMemo(() => {
    if (numericBudget === null) return null;
    if (budgetUnit === 'sdg') return numericBudget;
    if (settings.exchangeRate && settings.exchangeRate > 0) {
      return numericBudget * settings.exchangeRate;
    }
    return null;
  }, [numericBudget, budgetUnit, settings.exchangeRate]);

  const recommendations = useMemo(() => {
    return phones
      .map((phone) => {
        const sdg = computePhoneSdgPrice(phone, settings.exchangeRate);
        const matchesUsage = phone.usageTags.includes(selectedUsage);

        let fitsBudget = true;
        if (numericBudget !== null) {
          if (budgetUnit === 'usd') {
            if (phone.usdPrice !== null && phone.usdPrice > 0) {
              fitsBudget = phone.usdPrice <= numericBudget;
            } else if (maxSdgBudget !== null && sdg !== null) {
              fitsBudget = sdg <= maxSdgBudget;
            } else {
              fitsBudget = false;
            }
          } else {
            fitsBudget = sdg !== null && sdg <= numericBudget;
          }
        }

        const score = (matchesUsage ? 10 : 0) + (fitsBudget ? 5 : -10) + (phone.isFeatured ? 2 : 0);
        return { phone, sdg, matchesUsage, fitsBudget, score };
      })
      .filter((item) => item.fitsBudget && (item.matchesUsage || phones.length <= 6))
      .sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        return (b.sdg ?? 0) - (a.sdg ?? 0);
      });
  }, [phones, settings.exchangeRate, selectedUsage, numericBudget, budgetUnit, maxSdgBudget]);

  return (
    <>
      <SeoHead
        title="رشّح لي هاتفاً حسب الميزانية والاستخدام"
        description="حدد ميزانيتك التقريبية وأولوية استخدامك (كاميرا، ألعاب، بطارية، يومي) لتظهر لك أنسب الهواتف المعتمدة في سدنويا."
      />

      <div className="bg-[#F4F6F9] border-b border-[#E2E8F0] py-8">
        <div className="sudnoya-container">
          <nav aria-label="مسار التنقل" className="text-xs text-[#5B6B7F] mb-2 flex items-center gap-2">
            <Link to="/" className="hover:text-[#0B3B60]">الرئيسية</Link>
            <span aria-hidden="true">/</span>
            <span className="text-[#1E293B] font-medium">رشّح لي هاتفاً</span>
          </nav>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1E293B] mb-2">
            رشّح لي <span className="heading-highlight-amber">هاتفاً</span>
          </h1>
          <p className="text-sm text-[#5B6B7F] max-w-2xl leading-relaxed">
            أدخل الحد الأقصى لميزانيتك واختر أولويتك الأساسية لنرتّب لك الخيارات المعتمدة الأقرب
            لاحتياجك.
          </p>

          <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 card-flat p-5 space-y-3">
              <p className="text-sm font-bold text-[#1E293B]">1. ما الاستخدام الأهم بالنسبة لك؟</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {USAGE_OPTIONS.map(({ id, icon: Icon }) => {
                  const active = selectedUsage === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setSelectedUsage(id)}
                      aria-pressed={active}
                      className={`p-3.5 rounded-md border flex flex-col items-center justify-center gap-1.5 text-center cursor-pointer min-h-[82px] ${
                        active
                          ? 'bg-[#0B3B60] text-white border-[#0B3B60]'
                          : 'bg-[#F4F6F9] text-[#1E293B] border-[#E2E8F0] hover:border-[#0B3B60]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span className="text-sm font-bold">{USAGE_LABELS[id]}</span>
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-[#5B6B7F]">{USAGE_DESCRIPTIONS[selectedUsage]}</p>
            </div>

            <div className="lg:col-span-5 card-flat p-5 space-y-3">
              <p className="text-sm font-bold text-[#1E293B]">2. الحد الأقصى للميزانية (اختياري)</p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setBudgetUnit('sdg')}
                  aria-pressed={budgetUnit === 'sdg'}
                  className={`flex-1 py-2 text-xs font-bold cursor-pointer ${
                    budgetUnit === 'sdg' ? 'btn-primary' : 'btn-outline'
                  }`}
                >
                  بالجنيه السوداني
                </button>
                <button
                  type="button"
                  onClick={() => setBudgetUnit('usd')}
                  aria-pressed={budgetUnit === 'usd'}
                  className={`flex-1 py-2 text-xs font-bold cursor-pointer ${
                    budgetUnit === 'usd' ? 'btn-primary' : 'btn-outline'
                  }`}
                >
                  بالدولار الأمريكي
                </button>
              </div>

              <div>
                <label htmlFor="budget-input" className="sr-only">
                  الحد الأقصى للميزانية
                </label>
                <input
                  id="budget-input"
                  type="number"
                  min="0"
                  inputMode="numeric"
                  value={budgetValue}
                  onChange={(e) => setBudgetValue(e.target.value)}
                  placeholder={budgetUnit === 'sdg' ? 'مثال: 1500000' : 'مثال: 350'}
                  className="input-flat w-full px-3.5 py-2.5 text-base font-bold tabular-nums"
                />
              </div>

              {numericBudget !== null && budgetUnit === 'usd' && settings.exchangeRate ? (
                <p className="text-xs text-[#0B3B60] tabular-nums">
                  يعادل تقريباً {formatSdg(numericBudget * settings.exchangeRate)} (بسعر صرف{' '}
                  {formatNumber(settings.exchangeRate)}).
                </p>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      <div className="sudnoya-container py-8 space-y-5" aria-live="polite">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-[#1E293B]">
            الترشيحات <span className="heading-highlight-navy">المناسبة</span>{' '}
            <span className="text-sm font-normal text-[#5B6B7F] tabular-nums">
              ({recommendations.length})
            </span>
          </h2>
          {budgetValue ? (
            <button
              type="button"
              onClick={() => setBudgetValue('')}
              className="text-xs font-bold text-[#0B3B60] hover:underline cursor-pointer"
            >
              إزالة حد الميزانية
            </button>
          ) : null}
        </div>

        {recommendations.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {recommendations.map(({ phone }) => (
              <PhoneCard key={phone.id} phone={phone} />
            ))}
          </div>
        ) : (
          <div className="surface-muted p-8 text-center">
            <p className="text-base font-bold text-[#0B3B60] mb-1.5">
              {phones.length === 0
                ? 'لا توجد هواتف معتمدة للترشيح حالياً'
                : 'لم نجد هاتفاً ضمن هذه الميزانية والاستخدام'}
            </p>
            <p className="text-sm text-[#5B6B7F] max-w-md mx-auto">
              {phones.length === 0
                ? 'ستظهر الترشيحات تلقائياً بمجرد اعتماد الهواتف وإدخال أسعارها ومواصفاتها من لوحة الإدارة.'
                : 'جرّب رفع الميزانية أو اختيار نوع استخدام آخر للاطلاع على خيارات أوسع.'}
            </p>
          </div>
        )}
      </div>
    </>
  );
}
