import { useRef, useState, type FormEvent } from 'react';
import { Pencil, Plus, RefreshCw, Trash2, Upload, X } from 'lucide-react';
import {
  FEED_FORMAT_LABELS,
  LISTING_CATEGORIES,
  LISTING_CATEGORY_LABELS,
  SUDAN_CITIES,
} from '../../lib/constants';
import {
  fetchAndParseFeed,
  parseOfficialFeedContent,
  SAMPLE_FEED_JSON,
} from '../../lib/feedSyncService';
import {
  deleteFeedSource,
  recordFeedSyncError,
  saveFeedSource,
  syncFeedListingsToFirestore,
} from '../../lib/listingsFirestoreService';
import { formatArabicDate, sanitizeId } from '../../lib/format';
import type {
  CustomSection,
  FeedDefaultType,
  FeedFormat,
  FeedSource,
  Listing,
  ListingCategory,
} from '../../types';

interface Props {
  feeds: FeedSource[];
  listings: Listing[];
  sections: CustomSection[];
  onChanged: () => Promise<void>;
  onNotify: (msg: string) => void;
}

interface FeedForm {
  id: string;
  name: string;
  feedUrl: string;
  format: FeedFormat;
  defaultCategory: ListingCategory;
  defaultType: FeedDefaultType;
  defaultCity: string;
  sectionId: string;
  autoPublish: boolean;
  active: boolean;
}

function emptyFeedForm(defaultSectionId = ''): FeedForm {
  return {
    id: '',
    name: '',
    feedUrl: '',
    format: 'auto',
    defaultCategory: 'general',
    defaultType: 'auto',
    defaultCity: '',
    sectionId: defaultSectionId,
    autoPublish: true,
    active: true,
  };
}

export function AdminFeedsTab({ feeds, listings, sections, onChanged, onNotify }: Props) {
  const [editing, setEditing] = useState<FeedForm | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [syncingAll, setSyncingAll] = useState(false);

  // Manual file/paste feed import for a selected source
  const [importTarget, setImportTarget] = useState<FeedSource | null>(null);
  const [importText, setImportText] = useState('');
  const [importing, setImporting] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const openNew = () => {
    setIsNew(true);
    setEditing(emptyFeedForm(sections[0]?.id || ''));
  };

  const openEdit = (f: FeedSource) => {
    setIsNew(false);
    setEditing({
      id: f.id,
      name: f.name,
      feedUrl: f.feedUrl,
      format: f.format,
      defaultCategory: f.defaultCategory,
      defaultType: f.defaultType,
      defaultCity: f.defaultCity,
      sectionId: f.sectionId || '',
      autoPublish: f.autoPublish,
      active: f.active,
    });
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.name.trim()) {
      onNotify('يرجى إدخال اسم المصدر الرسمي.');
      return;
    }
    if (editing.feedUrl.trim() && !editing.feedUrl.trim().startsWith('https://')) {
      onNotify('يجب أن يبدأ رابط التغذية بـ https://');
      return;
    }
    setSaving(true);
    try {
      const cleanUrl = editing.feedUrl.trim();
      const savedId = await saveFeedSource(
        {
          id: isNew ? sanitizeId(editing.id || editing.name) : editing.id,
          name: editing.name,
          feedUrl: cleanUrl,
          format: editing.format,
          defaultCategory: editing.defaultCategory,
          defaultType: editing.defaultType,
          defaultCity: editing.defaultCity,
          sectionId: editing.sectionId,
          autoPublish: editing.autoPublish,
          active: editing.active,
        },
        isNew,
      );

      let syncMessage = '';
      if (cleanUrl && editing.active) {
        const savedSource: FeedSource = {
          id: savedId,
          name: editing.name.trim(),
          feedUrl: cleanUrl,
          format: editing.format,
          defaultCategory: editing.defaultCategory,
          defaultType: editing.defaultType,
          defaultCity: editing.defaultCity.trim(),
          sectionId: editing.sectionId,
          autoPublish: editing.autoPublish,
          active: editing.active,
          lastSyncedAt: null,
          lastSyncSummary: '',
          createdAt: null,
          updatedAt: null,
        };
        try {
          const parsed = await fetchAndParseFeed(savedSource);
          if (parsed.length === 0) {
            const msg = 'الرابط يعمل لكنه لا يحتوي على أي إعلانات حالياً.';
            await recordFeedSyncError(savedId, msg);
            syncMessage = ` — ${msg}`;
          } else {
            const existingIds = new Set(listings.map((l) => l.id));
            const { added, updated } = await syncFeedListingsToFirestore(
              savedSource,
              parsed,
              existingIds,
            );
            syncMessage = ` — تم جلب ${added} إعلان جديد و${updated} محدّث${savedSource.autoPublish ? ' ونُشرت تلقائياً' : ' كمسودات'}.`;
          }
        } catch (syncError) {
          const msg = syncError instanceof Error ? syncError.message : 'تعذر مزامنة الرابط.';
          await recordFeedSyncError(savedId, msg).catch(() => {});
          syncMessage = ` — فشل الجلب الفوري: ${msg}`;
        }
      }

      setEditing(null);
      await onChanged();
      onNotify(
        `${isNew ? 'تمت إضافة المصدر' : 'تم تحديث المصدر'}${syncMessage || (cleanUrl ? '.' : ' (يمكنك رفع ملف تغذية له الآن).')}`,
      );
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'تعذر حفظ المصدر.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (f: FeedSource) => {
    if (!window.confirm(`حذف مصدر التغذية "${f.name}"؟`)) return;
    try {
      await deleteFeedSource(f.id);
      await onChanged();
      onNotify('تم حذف المصدر.');
    } catch {
      onNotify('تعذر حذف المصدر.');
    }
  };

  const handleSyncOne = async (f: FeedSource) => {
    setSyncingId(f.id);
    try {
      const parsed = await fetchAndParseFeed(f);
      if (parsed.length === 0) {
        const msg = 'الرابط يعمل لكنه لا يحتوي على أي إعلانات حالياً.';
        await recordFeedSyncError(f.id, msg).catch(() => {});
        await onChanged();
        onNotify(`مصدر "${f.name}": ${msg}`);
        return;
      }
      const existingIds = new Set(listings.map((l) => l.id));
      const { added, updated } = await syncFeedListingsToFirestore(f, parsed, existingIds);
      await onChanged();
      onNotify(
        `تمت مزامنة "${f.name}": ${added} إعلان جديد، ${updated} إعلان محدّث${f.autoPublish ? ' (نُشرت تلقائياً)' : ' (محفوظة كمسودات)'}.`,
      );
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'تعذر مزامنة المصدر.';
      await recordFeedSyncError(f.id, msg).catch(() => {});
      await onChanged();
      onNotify(`فشل جلب "${f.name}": ${msg}`);
    } finally {
      setSyncingId(null);
    }
  };

  const handleSyncAll = async () => {
    const activeFeeds = feeds.filter((f) => f.active && f.feedUrl.startsWith('https://'));
    if (activeFeeds.length === 0) {
      onNotify('لا توجد مصادر نشطة مرتبطة برابط رسمي حالياً.');
      return;
    }
    setSyncingAll(true);
    const existingIds = new Set(listings.map((l) => l.id));
    let totalAdded = 0;
    let totalUpdated = 0;
    let failed = 0;
    for (const f of activeFeeds) {
      try {
        const parsed = await fetchAndParseFeed(f);
        if (parsed.length === 0) {
          await recordFeedSyncError(f.id, 'الرابط يعمل لكنه لا يحتوي على إعلانات حالياً.').catch(() => {});
          continue;
        }
        const { added, updated } = await syncFeedListingsToFirestore(f, parsed, existingIds);
        totalAdded += added;
        totalUpdated += updated;
      } catch (err) {
        failed += 1;
        const msg = err instanceof Error ? err.message : 'تعذر مزامنة المصدر.';
        await recordFeedSyncError(f.id, msg).catch(() => {});
      }
    }
    setSyncingAll(false);
    await onChanged();
    onNotify(
      `انتهت مزامنة المصادر النشطة: ${totalAdded} إعلان جديد، ${totalUpdated} محدّث${failed > 0 ? `، وفشل ${failed} مصدر (راجع السبب تحت كل مصدر)` : ''}.`,
    );
  };

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setImportText(reader.result);
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const handleImportSubmit = async () => {
    if (!importTarget || !importText.trim()) {
      onNotify('الصق محتوى ملف التغذية أو ارفعه أولاً.');
      return;
    }
    setImporting(true);
    try {
      const parsed = parseOfficialFeedContent(importText, importTarget);
      if (parsed.length === 0) {
        onNotify('لم يتم العثور على إعلانات صالحة داخل الملف.');
        return;
      }
      const existingIds = new Set(listings.map((l) => l.id));
      const { added, updated } = await syncFeedListingsToFirestore(
        importTarget,
        parsed,
        existingIds,
      );
      setImportText('');
      setImportTarget(null);
      await onChanged();
      onNotify(
        `تم استيراد "${importTarget.name}": ${added} إعلان جديد، ${updated} محدّث${importTarget.autoPublish ? ' ونُشرت تلقائياً' : ''}.`,
      );
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'تعذر تحليل ملف التغذية.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#5B6B7F]">
          أضف أي رابط تغذية رسمي تحصل عليه من منصة شريكة ليُجلب ويُنشر تلقائياً بدون تعبئة يدوية.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {feeds.some((f) => f.active && f.feedUrl) ? (
            <button
              type="button"
              onClick={() => void handleSyncAll()}
              disabled={syncingAll}
              className="btn-amber px-4 py-2 text-xs sm:text-sm font-bold gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${syncingAll ? 'animate-spin' : ''}`} />
              {syncingAll ? 'جارٍ المزامنة...' : 'مزامنة كل المصادر النشطة'}
            </button>
          ) : null}
          <button
            type="button"
            onClick={openNew}
            className="btn-primary px-5 py-2 text-xs sm:text-sm font-bold gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            إضافة مصدر رسمي
          </button>
        </div>
      </div>

      {editing ? (
        <form onSubmit={handleSave} className="card-flat p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-[#E2E8F0]">
            <h3 className="text-lg font-bold text-[#1E293B]">
              {isNew ? 'إضافة مصدر تغذية رسمي' : `تعديل: ${editing.name}`}
            </h3>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="btn-outline w-9 h-9 cursor-pointer"
              aria-label="إغلاق"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <label className="space-y-1">
              <span className="text-xs font-bold text-[#5B6B7F]">اسم المصدر *</span>
              <input
                type="text"
                required
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                placeholder="مثال: منصة سكن / السوق المفتوح"
                className="input-flat w-full px-3.5 py-2 text-sm"
              />
            </label>

            <label className="space-y-1 sm:col-span-2">
              <span className="text-xs font-bold text-[#5B6B7F]">رابط التغذية الرسمي (https://)</span>
              <input
                type="url"
                dir="ltr"
                value={editing.feedUrl}
                onChange={(e) => setEditing({ ...editing, feedUrl: e.target.value })}
                placeholder="https://partner.example.com/feed.json"
                className="input-flat w-full px-3.5 py-2 text-sm font-latin"
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-bold text-[#5B6B7F]">نوع الرابط</span>
              <select
                value={editing.format}
                onChange={(e) => setEditing({ ...editing, format: e.target.value as FeedFormat })}
                className="input-flat w-full px-3.5 py-2 text-sm"
              >
                {(['auto', 'json', 'rss'] as FeedFormat[]).map((fmt) => (
                  <option key={fmt} value={fmt}>
                    {FEED_FORMAT_LABELS[fmt]}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-xs font-bold text-[#5B6B7F]">التصنيف الافتراضي</span>
              <select
                value={editing.defaultCategory}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    defaultCategory: e.target.value as ListingCategory,
                  })
                }
                className="input-flat w-full px-3.5 py-2 text-sm"
              >
                {LISTING_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {LISTING_CATEGORY_LABELS[c]}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-xs font-bold text-[#5B6B7F]">نوع العرض الافتراضي</span>
              <select
                value={editing.defaultType}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    defaultType: e.target.value as FeedDefaultType,
                  })
                }
                className="input-flat w-full px-3.5 py-2 text-sm"
              >
                <option value="auto">اكتشاف تلقائي (بيع / إيجار / خدمة / منشور)</option>
                <option value="sale">بيع</option>
                <option value="rent">إيجار</option>
                <option value="service">خدمة</option>
                <option value="post">منشور / محتوى عام</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-xs font-bold text-[#5B6B7F]">القسم الذي يُعرض فيه المحتوى</span>
              <select
                value={editing.sectionId}
                onChange={(e) => setEditing({ ...editing, sectionId: e.target.value })}
                className="input-flat w-full px-3.5 py-2 text-sm font-bold"
              >
                <option value="">بدون قسم (غير معروض في الرئيسية)</option>
                {sections.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-xs font-bold text-[#5B6B7F]">المدينة الافتراضية</span>
              <select
                value={editing.defaultCity}
                onChange={(e) => setEditing({ ...editing, defaultCity: e.target.value })}
                className="input-flat w-full px-3.5 py-2 text-sm"
              >
                <option value="">اكتشاف تلقائي من نص الإعلان</option>
                {SUDAN_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex items-center gap-2 text-sm font-bold text-[#1E293B] cursor-pointer pt-5">
              <input
                type="checkbox"
                checked={editing.autoPublish}
                onChange={(e) => setEditing({ ...editing, autoPublish: e.target.checked })}
                className="w-4 h-4 accent-[#0B3B60]"
              />
              <span>نشر الإعلانات تلقائياً فور الجلب</span>
            </label>

            <label className="flex items-center gap-2 text-sm font-bold text-[#1E293B] cursor-pointer pt-5">
              <input
                type="checkbox"
                checked={editing.active}
                onChange={(e) => setEditing({ ...editing, active: e.target.checked })}
                className="w-4 h-4 accent-[#0B3B60]"
              />
              <span>مصدر نشط للمزامنة الجماعية</span>
            </label>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="btn-primary px-6 py-2 text-sm font-bold cursor-pointer disabled:opacity-50"
            >
              {saving ? 'جارٍ الحفظ والمزامنة...' : 'حفظ ومزامنة المصدر'}
            </button>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="btn-outline px-4 py-2 text-sm font-bold cursor-pointer"
            >
              إلغاء
            </button>
          </div>
        </form>
      ) : null}

      {importTarget ? (
        <div className="card-flat p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-[#E2E8F0]">
            <div>
              <h3 className="text-base font-bold text-[#1E293B]">
                استيراد ملف تغذية مباشرة لمصدر: {importTarget.name}
              </h3>
              <p className="text-xs text-[#5B6B7F] mt-1">
                استخدم هذا الخيار إذا أرسل لك الشريك ملف تغذية أو لم يفعّل المشاركة المباشرة مع المتصفحات بعد.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setImportTarget(null);
                setImportText('');
              }}
              className="btn-outline w-9 h-9 cursor-pointer"
              aria-label="إغلاق"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setImportText(SAMPLE_FEED_JSON)}
              className="btn-outline px-3.5 py-1.5 text-xs font-bold cursor-pointer"
            >
              إدراج نموذج تجريبي للتنسيق
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="btn-outline px-3.5 py-1.5 text-xs font-bold gap-1.5 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              رفع ملف من الجهاز
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".json,.xml,.rss,.txt"
              onChange={handleFilePick}
              className="hidden"
            />
          </div>

          <textarea
            rows={8}
            dir="ltr"
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder='{"listings": [...]} أو محتوى ملف RSS / XML'
            className="input-flat w-full p-3 text-xs font-latin"
          />

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => void handleImportSubmit()}
              disabled={importing}
              className="btn-primary px-6 py-2 text-sm font-bold cursor-pointer disabled:opacity-50"
            >
              {importing ? 'جارٍ الاستيراد والنشر...' : 'جلب ونشر الإعلانات الآن'}
            </button>
            <button
              type="button"
              onClick={() => {
                setImportTarget(null);
                setImportText('');
              }}
              className="btn-outline px-4 py-2 text-sm font-bold cursor-pointer"
            >
              إلغاء
            </button>
          </div>
        </div>
      ) : null}

      <div className="space-y-3">
        {feeds.map((f) => {
          const count = listings.filter((l) => l.feedId === f.id).length;
          const assignedSection = sections.find((s) => s.id === f.sectionId);
          return (
            <div
              key={f.id}
              className="card-flat p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="font-bold text-[#1E293B]">{f.name}</h4>
                  <span
                    className={`px-2 py-0.5 text-[11px] font-bold rounded ${
                      f.active
                        ? 'bg-[#E8F1F8] text-[#0B3B60]'
                        : 'bg-[#F4F6F9] text-[#5B6B7F]'
                    }`}
                  >
                    {f.active ? 'نشط' : 'متوقف'}
                  </span>
                  {assignedSection ? (
                    <span className="px-2 py-0.5 text-[11px] font-bold rounded bg-[#0B3B60] text-white">
                      {assignedSection.name}
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 text-[11px] font-bold rounded bg-[#F4F6F9] text-[#5B6B7F]">
                      بدون قسم
                    </span>
                  )}
                  {f.autoPublish ? (
                    <span className="px-2 py-0.5 text-[11px] font-bold rounded bg-[#FFF3DC] text-[#8C5100]">
                      نشر تلقائي
                    </span>
                  ) : null}
                </div>
                <p className="text-xs text-[#5B6B7F] font-latin truncate" dir="ltr">
                  {f.feedUrl || 'بدون رابط مباشر — استيراد ملفات فقط'}
                </p>
                <p className="text-xs text-[#5B6B7F] flex flex-wrap gap-2">
                  <span>{LISTING_CATEGORY_LABELS[f.defaultCategory]}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{count} إعلان محفوظ</span>
                  {f.lastSyncedAt ? (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>آخر مزامنة: {formatArabicDate(f.lastSyncedAt)}</span>
                    </>
                  ) : null}
                </p>
                {f.lastSyncSummary ? (
                  <p
                    className={`text-xs font-medium rounded px-2.5 py-1.5 inline-block ${
                      f.lastSyncSummary.startsWith('فشل')
                        ? 'bg-[#FEF3F2] border border-[#FECDCA] text-[#B42318]'
                        : 'bg-[#E8F1F8] text-[#0B3B60]'
                    }`}
                  >
                    {f.lastSyncSummary}
                  </p>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {f.feedUrl ? (
                  <button
                    type="button"
                    onClick={() => void handleSyncOne(f)}
                    disabled={syncingId === f.id || syncingAll}
                    className="btn-amber px-3.5 h-9 text-xs font-bold gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${syncingId === f.id ? 'animate-spin' : ''}`}
                    />
                    {syncingId === f.id ? 'جارٍ الجلب...' : 'مزامنة الآن'}
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => {
                    setImportTarget(f);
                    setImportText('');
                  }}
                  className="btn-outline px-3 h-9 text-xs font-bold gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  رفع ملف
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(f)}
                  aria-label={`تعديل ${f.name}`}
                  className="btn-outline w-9 h-9 cursor-pointer"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(f)}
                  aria-label={`حذف ${f.name}`}
                  className="btn-outline w-9 h-9 text-[#B42318] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}

        {feeds.length === 0 ? (
          <div className="surface-muted p-8 text-center space-y-3">
            <h4 className="font-bold text-[#1E293B]">لا توجد مصادر تغذية رسمية مربوطة بعد</h4>
            <p className="text-sm text-[#5B6B7F] max-w-xl mx-auto leading-relaxed">
              اضغط «إضافة مصدر رسمي» لإدخال رابط التغذية الذي تحصل عليه من أي منصة شريكة (مثل منصة سكن أو السوق المفتوح أو عقارك أو نايل إكس)، وسيتولى سدنويا جلب الإعلانات وتصنيفها حسب المدينة والسعر ونشرها تلقائياً.
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
