import { useRef, useState } from 'react';
import { CheckCircle2, ClipboardPaste, Download, Eye, History, Pencil, Plus, Trash2, Upload, X } from 'lucide-react';
import { SmartImage } from '../../components/SmartImage';
import {
  fetchPhoneSpecsFromWikipedia,
  isConfidentPhoneMatch,
  searchWikipediaPhones,
  type WikiSearchCandidate,
} from '../../lib/autoFetchService';
import { EMPTY_SPECS, FALLBACK_PHONE_IMAGE, SPEC_LABELS, USAGE_LABELS } from '../../lib/constants';
import { deletePhone, fetchPriceHistory, savePhone } from '../../lib/firestoreService';
import {
  computePhoneSdgPrice,
  formatArabicDate,
  formatNumber,
  formatSdg,
  formatUsd,
  parseCsvLines,
  sanitizeId,
  slugifyLatin,
} from '../../lib/format';
import {
  BULK_IMPORT_TEMPLATE_JSON,
  parseBulkPhonesInput,
  parsePastedPhoneSpecs,
} from '../../lib/specParser';
import type { Brand, Phone, PriceHistoryEntry, PriceSource, UsageTag } from '../../types';

interface Props {
  phones: Phone[];
  brands: Brand[];
  exchangeRate: number | null;
  onChanged: () => Promise<void>;
  onNotify: (msg: string) => void;
}

interface PhoneDraftForm {
  id: string;
  slug: string;
  brandId: string;
  name: string;
  modelCode: string;
  status: 'draft' | 'published';
  isFeatured: boolean;
  featuredOrder: string;
  usageTags: UsageTag[];
  releaseYear: string;
  imagesText: string;
  imageAlt: string;
  priceSource: PriceSource;
  usdPrice: string;
  manualSdgPrice: string;
  summary: string;
  specs: Record<string, string>;
  prosText: string;
  consText: string;
  alternativePhoneIds: string[];
  priceNote: string;
}

function emptyForm(defaultBrandId: string): PhoneDraftForm {
  return {
    id: '',
    slug: '',
    brandId: defaultBrandId,
    name: '',
    modelCode: '',
    status: 'draft',
    isFeatured: false,
    featuredOrder: '0',
    usageTags: [],
    releaseYear: '',
    imagesText: '',
    imageAlt: '',
    priceSource: 'none',
    usdPrice: '',
    manualSdgPrice: '',
    summary: '',
    specs: { ...EMPTY_SPECS },
    prosText: '',
    consText: '',
    alternativePhoneIds: [],
    priceNote: '',
  };
}

function phoneToForm(p: Phone): PhoneDraftForm {
  return {
    id: p.id,
    slug: p.slug,
    brandId: p.brandId,
    name: p.name,
    modelCode: p.modelCode,
    status: p.status,
    isFeatured: p.isFeatured,
    featuredOrder: String(p.featuredOrder),
    usageTags: [...p.usageTags],
    releaseYear: p.releaseYear ? String(p.releaseYear) : '',
    imagesText: p.images.join('\n'),
    imageAlt: p.imageAlt,
    priceSource: p.priceSource,
    usdPrice: p.usdPrice !== null ? String(p.usdPrice) : '',
    manualSdgPrice: p.manualSdgPrice !== null ? String(p.manualSdgPrice) : '',
    summary: p.summary,
    specs: { ...p.specs },
    prosText: p.pros.join('\n'),
    consText: p.cons.join('\n'),
    alternativePhoneIds: [...p.alternativePhoneIds],
    priceNote: '',
  };
}

export function AdminPhonesTab({ phones, brands, exchangeRate, onChanged, onNotify }: Props) {
  const [filterStatus, setFilterStatus] = useState<'all' | 'draft' | 'published'>('all');
  const [editing, setEditing] = useState<PhoneDraftForm | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [historyPhone, setHistoryPhone] = useState<Phone | null>(null);
  const [historyEntries, setHistoryEntries] = useState<PriceHistoryEntry[]>([]);
  const [originalPriceKey, setOriginalPriceKey] = useState('');

  // Auto-fetch from Wikipedia (single phone inside form)
  const [wikiQuery, setWikiQuery] = useState('');
  const [wikiSearching, setWikiSearching] = useState(false);
  const [wikiFetching, setWikiFetching] = useState(false);
  const [wikiCandidates, setWikiCandidates] = useState<WikiSearchCandidate[]>([]);

  // Instant smart paste parser
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pasteText, setPasteText] = useState('');

  // Bulk import panel
  const [showBulkImport, setShowBulkImport] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [importingBulk, setImportingBulk] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Batch auto-fill empty drafts
  const [batchStatus, setBatchStatus] = useState<string | null>(null);
  const [publishingId, setPublishingId] = useState<string | null>(null);
  const [publishingAll, setPublishingAll] = useState(false);

  const visiblePhones = phones.filter((p) =>
    filterStatus === 'all' ? true : p.status === filterStatus,
  );

  const emptyDrafts = phones.filter(
    (p) =>
      p.status === 'draft' &&
      !p.specs.display &&
      !p.specs.processor &&
      !p.specs.battery,
  );

  const readyDrafts = phones.filter(
    (p) =>
      p.status === 'draft' &&
      Boolean(p.specs.display || p.specs.processor || p.specs.battery),
  );

  const handleQuickPublishPhone = async (p: Phone) => {
    setPublishingId(p.id);
    try {
      await savePhone(
        {
          id: p.id,
          slug: p.slug,
          brandId: p.brandId,
          name: p.name,
          modelCode: p.modelCode,
          status: 'published',
          isFeatured: p.isFeatured,
          featuredOrder: p.featuredOrder,
          usageTags: p.usageTags,
          releaseYear: p.releaseYear,
          images: p.images,
          imageAlt: p.imageAlt || p.name,
          usdPrice: p.usdPrice,
          manualSdgPrice: p.manualSdgPrice,
          priceSource: p.priceSource,
          summary: p.summary,
          specs: p.specs,
          pros: p.pros,
          cons: p.cons,
          alternativePhoneIds: p.alternativePhoneIds,
        },
        false,
        { recordPriceHistory: false, exchangeRate },
      );
      await onChanged();
      onNotify(`تم نشر الهاتف "${p.name}" بنجاح وأصبح ظاهراً للزوار.`);
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'تعذر نشر الهاتف.');
    } finally {
      setPublishingId(null);
    }
  };

  const handlePublishReadyDrafts = async () => {
    if (readyDrafts.length === 0) {
      onNotify('لا توجد مسودات جاهزة (بها مواصفات) للنشر حالياً.');
      return;
    }
    if (!window.confirm(`هل تريد نشر ${readyDrafts.length} مسودة جاهزة الآن ليراها الزوار؟`)) return;
    setPublishingAll(true);
    let publishedCount = 0;
    try {
      for (const p of readyDrafts) {
        await savePhone(
          {
            id: p.id,
            slug: p.slug,
            brandId: p.brandId,
            name: p.name,
            modelCode: p.modelCode,
            status: 'published',
            isFeatured: p.isFeatured,
            featuredOrder: p.featuredOrder,
            usageTags: p.usageTags,
            releaseYear: p.releaseYear,
            images: p.images,
            imageAlt: p.imageAlt || p.name,
            usdPrice: p.usdPrice,
            manualSdgPrice: p.manualSdgPrice,
            priceSource: p.priceSource,
            summary: p.summary,
            specs: p.specs,
            pros: p.pros,
            cons: p.cons,
            alternativePhoneIds: p.alternativePhoneIds,
          },
          false,
          { recordPriceHistory: false, exchangeRate },
        );
        publishedCount += 1;
      }
      await onChanged();
      onNotify(`تم نشر ${publishedCount} هاتف بنجاح وأصبحت جميعها ظاهرة للزوار.`);
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'تعذر إكمال نشر جميع المسودات.');
    } finally {
      setPublishingAll(false);
    }
  };

  const openNew = () => {
    setIsNew(true);
    setEditing(emptyForm(brands[0]?.id || ''));
    setOriginalPriceKey('');
    setWikiQuery('');
    setWikiCandidates([]);
    setShowPasteBox(false);
    setPasteText('');
  };

  const openEdit = (p: Phone) => {
    setIsNew(false);
    setEditing(phoneToForm(p));
    setOriginalPriceKey(`${p.priceSource}|${p.usdPrice ?? ''}|${p.manualSdgPrice ?? ''}`);
    setWikiQuery(p.name);
    setWikiCandidates([]);
    setShowPasteBox(false);
    setPasteText('');
  };

  const handleWikiSearch = async () => {
    const q = (wikiQuery || editing?.name || '').trim();
    if (!q) {
      onNotify('أدخل اسم الهاتف بالإنجليزية أولاً ثم اضغط بحث.');
      return;
    }
    setWikiSearching(true);
    setWikiCandidates([]);
    try {
      const results = await searchWikipediaPhones(q);
      if (results.length === 0) {
        onNotify('لم يتم العثور على نتائج مطابقة لهذا الهاتف في ويكيبيديا.');
      } else {
        setWikiCandidates(results);
      }
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'تعذر البحث في ويكيبيديا.');
    } finally {
      setWikiSearching(false);
    }
  };

  const handleWikiApply = async (candidate: WikiSearchCandidate) => {
    if (!editing) return;
    setWikiFetching(true);
    try {
      const data = await fetchPhoneSpecsFromWikipedia(candidate.title);
      setEditing((curr) => {
        if (!curr) return null;
        const mergedImages = data.imageUrl
          ? [
              data.imageUrl,
              ...parseCsvLines(curr.imagesText, 6, 500).filter((u) => u !== data.imageUrl),
            ].slice(0, 6)
          : parseCsvLines(curr.imagesText, 6, 500);
        return {
          ...curr,
          name: curr.name || data.sourceTitle,
          modelCode: data.modelCode || curr.modelCode,
          releaseYear: data.releaseYear ? String(data.releaseYear) : curr.releaseYear,
          imagesText: mergedImages.join('\n'),
          summary: data.summary || curr.summary,
          specs: {
            ...curr.specs,
            ...Object.fromEntries(
              Object.entries(data.specs).filter(([, v]) => Boolean(v)),
            ),
          },
        };
      });
      setWikiCandidates([]);
      const count = Object.values(data.specs).filter(Boolean).length;
      onNotify(`تم جلب ${count} مواصفة${data.imageUrl ? ' وصورة' : ''} من: ${data.sourceTitle}. راجعها ثم اضغط حفظ.`);
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'تعذر جلب مواصفات الهاتف.');
    } finally {
      setWikiFetching(false);
    }
  };

  const handleApplyPastedSpecs = () => {
    if (!editing) return;
    if (!pasteText.trim()) {
      onNotify('الصق نص المواصفات أولاً ثم اضغط استخراج.');
      return;
    }
    const parsed = parsePastedPhoneSpecs(pasteText);
    if (parsed.matchedFieldsCount === 0) {
      onNotify('لم يتم التعرف على مواصفات في النص الملصوق. تأكد أن كل سطر بصيغة (الاسم: القيمة).');
      return;
    }
    setEditing((curr) => {
      if (!curr) return null;
      const mergedImages = parsed.imageUrl
        ? [
            parsed.imageUrl,
            ...parseCsvLines(curr.imagesText, 6, 500).filter((u) => u !== parsed.imageUrl),
          ].slice(0, 6)
        : parseCsvLines(curr.imagesText, 6, 500);
      return {
        ...curr,
        name: curr.name || parsed.name || '',
        modelCode: parsed.modelCode || curr.modelCode,
        releaseYear: parsed.releaseYear ? String(parsed.releaseYear) : curr.releaseYear,
        usdPrice: parsed.usdPrice ? String(parsed.usdPrice) : curr.usdPrice,
        priceSource: parsed.usdPrice && curr.priceSource === 'none' ? 'auto' : curr.priceSource,
        imagesText: mergedImages.join('\n'),
        specs: {
          ...curr.specs,
          ...Object.fromEntries(
            Object.entries(parsed.specs).filter(([, v]) => Boolean(v)),
          ),
        },
      };
    });
    setShowPasteBox(false);
    setPasteText('');
    onNotify(`تم استخراج وتعبئة ${parsed.matchedFieldsCount} حقل تلقائياً. راجع البيانات ثم احفظ.`);
  };

  const handleBatchAutoFill = async () => {
    if (emptyDrafts.length === 0) {
      onNotify('لا توجد مسودات فارغة بحاجة لجلب تلقائي.');
      return;
    }
    const sleep = (ms: number) => new Promise((r) => window.setTimeout(r, ms));
    let updated = 0;
    let skipped = 0;
    for (let i = 0; i < emptyDrafts.length; i += 1) {
      const p = emptyDrafts[i];
      setBatchStatus(`جارٍ الجلب التلقائي: ${i + 1} من ${emptyDrafts.length} (${p.name})`);
      try {
        const candidates = await searchWikipediaPhones(p.name);
        await sleep(300);
        const best = candidates.find((c) => isConfidentPhoneMatch(p.name, c.title));
        if (!best) {
          skipped += 1;
          continue;
        }
        const data = await fetchPhoneSpecsFromWikipedia(best.title);
        await sleep(300);
        if (Object.values(data.specs).filter(Boolean).length === 0) {
          skipped += 1;
          continue;
        }
        await savePhone(
          {
            id: p.id,
            slug: p.slug,
            brandId: p.brandId,
            name: p.name,
            modelCode: data.modelCode || p.modelCode,
            status: 'draft',
            isFeatured: p.isFeatured,
            featuredOrder: p.featuredOrder,
            usageTags: p.usageTags,
            releaseYear: data.releaseYear || p.releaseYear,
            images: data.imageUrl ? [data.imageUrl, ...p.images.filter((u) => u !== data.imageUrl)].slice(0, 6) : p.images,
            imageAlt: p.imageAlt || p.name,
            usdPrice: p.usdPrice,
            manualSdgPrice: p.manualSdgPrice,
            priceSource: p.priceSource,
            summary: data.summary || p.summary,
            specs: {
              ...p.specs,
              ...Object.fromEntries(
                Object.entries(data.specs).filter(([, v]) => Boolean(v)),
              ),
            },
            pros: p.pros,
            cons: p.cons,
            alternativePhoneIds: p.alternativePhoneIds,
          },
          false,
          { recordPriceHistory: false, exchangeRate },
        );
        updated += 1;
      } catch {
        skipped += 1;
      }
    }
    setBatchStatus(null);
    await onChanged();
    onNotify(`انتهى الجلب التلقائي: تم تحديث ${updated} مسودة بنجاح، وتخطي ${skipped} لعدم تطابق دقيق.`);
  };

  const handleBulkFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setBulkText(reader.result);
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const handleBulkImportSubmit = async () => {
    if (!bulkText.trim()) {
      onNotify('الصق البيانات أو ارفع ملفاً أولاً.');
      return;
    }
    if (brands.length === 0) {
      onNotify('أضف الشركات أولاً قبل استيراد الهواتف.');
      return;
    }
    setImportingBulk(true);
    try {
      const rows = parseBulkPhonesInput(bulkText, brands);
      if (rows.length === 0) {
        onNotify('لم يتم العثور على هواتف صالحة للاستيراد.');
        return;
      }
      const existingIds = new Set(phones.map((p) => p.id));
      let savedCount = 0;
      for (const row of rows) {
        const isNewRow = !existingIds.has(row.id);
        await savePhone(
          {
            id: row.id,
            slug: row.slug,
            brandId: row.brandId,
            name: row.name,
            modelCode: row.modelCode,
            status: row.status,
            isFeatured: false,
            featuredOrder: phones.length + savedCount + 1,
            usageTags: row.usageTags,
            releaseYear: row.releaseYear,
            images: row.imageUrl ? [row.imageUrl] : [],
            imageAlt: row.name,
            usdPrice: row.usdPrice,
            manualSdgPrice: row.manualSdgPrice,
            priceSource: row.priceSource,
            summary: row.summary,
            specs: { ...EMPTY_SPECS, ...row.specs },
            pros: [],
            cons: [],
            alternativePhoneIds: [],
          },
          isNewRow,
          {
            recordPriceHistory: row.priceSource !== 'none',
            exchangeRate,
            note: 'استيراد جماعي من الإدارة',
          },
        );
        existingIds.add(row.id);
        savedCount += 1;
      }
      setBulkText('');
      setShowBulkImport(false);
      await onChanged();
      onNotify(`تم استيراد وحفظ ${savedCount} هاتف بنجاح.`);
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'تعذر تحليل ملف الاستيراد. تحقق من التنسيق.');
    } finally {
      setImportingBulk(false);
    }
  };

  const toggleUsage = (tag: UsageTag) => {
    if (!editing) return;
    const exists = editing.usageTags.includes(tag);
    setEditing({
      ...editing,
      usageTags: exists
        ? editing.usageTags.filter((t) => t !== tag)
        : [...editing.usageTags, tag].slice(0, 5),
    });
  };

  const toggleAlt = (altId: string) => {
    if (!editing) return;
    const exists = editing.alternativePhoneIds.includes(altId);
    setEditing({
      ...editing,
      alternativePhoneIds: exists
        ? editing.alternativePhoneIds.filter((id) => id !== altId)
        : [...editing.alternativePhoneIds, altId].slice(0, 6),
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if (!editing.name.trim() || !editing.brandId) {
      onNotify('يرجى إدخال اسم الهاتف واختيار الشركة.');
      return;
    }

    const id = isNew ? sanitizeId(editing.id || editing.slug || editing.name) : editing.id;
    const slug = slugifyLatin(editing.slug || editing.name);
    const usdPrice = editing.usdPrice.trim() ? Number(editing.usdPrice) : null;
    const manualSdgPrice = editing.manualSdgPrice.trim() ? Number(editing.manualSdgPrice) : null;
    const newPriceKey = `${editing.priceSource}|${usdPrice ?? ''}|${manualSdgPrice ?? ''}`;
    const shouldLogHistory =
      editing.priceSource !== 'none' && (isNew || newPriceKey !== originalPriceKey || Boolean(editing.priceNote.trim()));

    setSaving(true);
    try {
      await savePhone(
        {
          id,
          slug,
          brandId: editing.brandId,
          name: editing.name,
          modelCode: editing.modelCode,
          status: editing.status,
          isFeatured: editing.isFeatured,
          featuredOrder: Number(editing.featuredOrder) || 0,
          usageTags: editing.usageTags,
          releaseYear: editing.releaseYear.trim() ? Number(editing.releaseYear) : null,
          images: parseCsvLines(editing.imagesText, 6, 500),
          imageAlt: editing.imageAlt || editing.name,
          usdPrice: Number.isFinite(usdPrice as number) ? usdPrice : null,
          manualSdgPrice: Number.isFinite(manualSdgPrice as number) ? manualSdgPrice : null,
          priceSource: editing.priceSource,
          summary: editing.summary,
          specs: {
            display: editing.specs.display || '',
            processor: editing.specs.processor || '',
            ram: editing.specs.ram || '',
            storage: editing.specs.storage || '',
            rearCamera: editing.specs.rearCamera || '',
            frontCamera: editing.specs.frontCamera || '',
            battery: editing.specs.battery || '',
            charging: editing.specs.charging || '',
            os: editing.specs.os || '',
            network: editing.specs.network || '',
            weight: editing.specs.weight || '',
            dimensions: editing.specs.dimensions || '',
            protection: editing.specs.protection || '',
            audio: editing.specs.audio || '',
            connectivity: editing.specs.connectivity || '',
          },
          pros: parseCsvLines(editing.prosText, 10, 200),
          cons: parseCsvLines(editing.consText, 10, 200),
          alternativePhoneIds: editing.alternativePhoneIds,
        },
        isNew,
        {
          recordPriceHistory: shouldLogHistory,
          exchangeRate,
          note: editing.priceNote.trim() || (isNew ? 'إضافة السعر الأولي' : 'تعديل السعر من الإدارة'),
        },
      );
      setEditing(null);
      await onChanged();
      onNotify(isNew ? 'تمت إضافة الهاتف بنجاح.' : 'تم تحديث بيانات الهاتف بنجاح.');
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'تعذر حفظ الهاتف.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (p: Phone) => {
    if (!window.confirm(`حذف الهاتف "${p.name}" نهائياً؟`)) return;
    try {
      await deletePhone(p.id);
      await onChanged();
      onNotify('تم حذف الهاتف.');
    } catch {
      onNotify('تعذر حذف الهاتف.');
    }
  };

  const openHistory = async (p: Phone) => {
    setHistoryPhone(p);
    setHistoryEntries([]);
    try {
      const entries = await fetchPriceHistory(p.id);
      setHistoryEntries(entries);
    } catch {
      onNotify('تعذر جلب سجل الأسعار.');
    }
  };

  const previewUsd = editing?.usdPrice.trim() ? Number(editing.usdPrice) : null;
  const previewManual = editing?.manualSdgPrice.trim() ? Number(editing.manualSdgPrice) : null;
  const previewSdg = editing
    ? computePhoneSdgPrice(
        {
          priceSource: editing.priceSource,
          usdPrice: Number.isFinite(previewUsd as number) ? previewUsd : null,
          manualSdgPrice: Number.isFinite(previewManual as number) ? previewManual : null,
        },
        exchangeRate,
      )
    : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'draft', 'published'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFilterStatus(st)}
              className={`px-4 py-2 text-xs font-bold cursor-pointer ${
                filterStatus === st ? 'btn-primary' : 'btn-outline'
              }`}
            >
              {st === 'all'
                ? `الكل (${phones.length})`
                : st === 'draft'
                  ? `مسودة (${phones.filter((p) => p.status === 'draft').length})`
                  : `منشور (${phones.filter((p) => p.status === 'published').length})`}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {readyDrafts.length > 0 ? (
            <button
              type="button"
              onClick={() => void handlePublishReadyDrafts()}
              disabled={publishingAll}
              className="btn-primary px-4 py-2 text-xs sm:text-sm font-bold gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              {publishingAll ? 'جارٍ النشر...' : `نشر ${readyDrafts.length} مسودة جاهزة`}
            </button>
          ) : null}

          {emptyDrafts.length > 0 ? (
            <button
              type="button"
              onClick={() => void handleBatchAutoFill()}
              disabled={Boolean(batchStatus)}
              className="btn-amber px-4 py-2 text-xs sm:text-sm font-bold gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              {batchStatus ? 'جارٍ الجلب...' : `جلب مواصفات ${emptyDrafts.length} مسودة تلقائياً`}
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => setShowBulkImport((v) => !v)}
            disabled={brands.length === 0}
            className="btn-outline px-4 py-2 text-xs sm:text-sm font-bold gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Upload className="w-4 h-4" />
            استيراد جماعي
          </button>

          <button
            type="button"
            onClick={openNew}
            disabled={brands.length === 0}
            className="btn-primary px-5 py-2 text-xs sm:text-sm font-bold gap-2 cursor-pointer disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            إضافة هاتف
          </button>
        </div>
      </div>

      {batchStatus ? (
        <div
          role="status"
          className="bg-[#FFF3DC] border border-[#F29C1F]/40 rounded px-4 py-3 text-sm font-bold text-[#8C5100]"
        >
          {batchStatus}
        </div>
      ) : null}

      {showBulkImport ? (
        <div className="card-flat p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-[#E2E8F0]">
            <div>
              <h3 className="text-base font-bold text-[#1E293B]">استيراد جماعي للهواتف</h3>
              <p className="text-xs text-[#5B6B7F] mt-1">
                الصق قائمة بصيغة جدول (الاسم، الشركة، السعر بالدولار، الشاشة، المعالج، الرام، التخزين، البطارية، الشحن) أو ملف بيانات منسق.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowBulkImport(false)}
              className="btn-outline w-9 h-9 cursor-pointer"
              aria-label="إغلاق الاستيراد"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setBulkText(BULK_IMPORT_TEMPLATE_JSON)}
              className="btn-outline px-3.5 py-1.5 text-xs font-bold cursor-pointer"
            >
              إدراج نموذج جاهز
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="btn-outline px-3.5 py-1.5 text-xs font-bold gap-1.5 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              رفع ملف من الجهاز
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,.csv,.tsv,.txt"
              onChange={handleBulkFile}
              className="hidden"
            />
          </div>

          <textarea
            rows={7}
            dir="ltr"
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
            placeholder="Samsung Galaxy A56 5G, Samsung, 449, 6.7 Super AMOLED, Exynos 1580, 8GB, 128GB, 5000 mAh, 45W"
            className="input-flat w-full p-3 text-xs font-latin"
          />

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => void handleBulkImportSubmit()}
              disabled={importingBulk}
              className="btn-primary px-6 py-2 text-sm font-bold cursor-pointer disabled:opacity-50"
            >
              {importingBulk ? 'جارٍ الاستيراد...' : 'تنفيذ الاستيراد الجماعي'}
            </button>
            <button
              type="button"
              onClick={() => setShowBulkImport(false)}
              className="btn-outline px-4 py-2 text-sm font-bold cursor-pointer"
            >
              إلغاء
            </button>
          </div>
        </div>
      ) : null}

      {editing ? (
        <form
          onSubmit={handleSave}
          className="card-flat p-5 sm:p-6 space-y-5"
        >
          <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0]">
            <h3 className="text-lg font-bold text-[#1E293B]">
              {isNew ? 'إضافة هاتف جديد' : `تعديل: ${editing.name}`}
            </h3>
            <button
              type="button"
              onClick={() => setEditing(null)}
              aria-label="إغلاق النموذج"
              className="btn-outline w-9 h-9 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Quick auto-fill tools */}
          <div className="surface-muted p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-[#0B3B60]">
                تعبئة تلقائية سريعة (بدون إدخال يدوي)
              </h4>
              <button
                type="button"
                onClick={() => setShowPasteBox((v) => !v)}
                className="btn-outline px-3 py-1.5 text-xs font-bold gap-1.5 cursor-pointer"
              >
                <ClipboardPaste className="w-3.5 h-3.5" />
                {showPasteBox ? 'إخفاء صندوق اللصق' : 'تعبئة فورية باللصق'}
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                dir="ltr"
                value={wikiQuery}
                onChange={(e) => setWikiQuery(e.target.value)}
                placeholder="Samsung Galaxy A55 5G"
                className="input-flat flex-1 px-3.5 py-2 text-sm font-latin bg-white"
              />
              <button
                type="button"
                onClick={() => void handleWikiSearch()}
                disabled={wikiSearching || wikiFetching}
                className="btn-amber px-4 py-2 text-xs sm:text-sm font-bold gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
              >
                <Download className="w-4 h-4" />
                {wikiSearching
                  ? 'جارٍ البحث...'
                  : wikiFetching
                    ? 'جارٍ الجلب...'
                    : 'جلب تلقائي من ويكيبيديا'}
              </button>
            </div>

            {wikiCandidates.length > 0 ? (
              <div className="space-y-1.5">
                <p className="text-xs font-bold text-[#1E293B]">
                  اختر الهاتف المطابق لتعبئة المواصفات والصورة تلقائياً:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {wikiCandidates.map((cand) => (
                    <button
                      key={cand.pageid}
                      type="button"
                      disabled={wikiFetching}
                      onClick={() => void handleWikiApply(cand)}
                      className="bg-white border border-[#CBD5E1] hover:border-[#0B3B60] rounded p-2.5 text-right cursor-pointer disabled:opacity-50"
                    >
                      <p className="text-xs font-bold text-[#0B3B60] font-latin" dir="ltr">
                        {cand.title}
                      </p>
                      {cand.snippet ? (
                        <p className="text-[11px] text-[#5B6B7F] line-clamp-2 mt-0.5" dir="ltr">
                          {cand.snippet}
                        </p>
                      ) : null}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {showPasteBox ? (
              <div className="space-y-2 pt-2 border-t border-[#E2E8F0]">
                <p className="text-xs text-[#5B6B7F]">
                  انسخ جدول مواصفات الهاتف من أي موقع (عربي أو إنجليزي) والصقه هنا لاستخراج الحقول تلقائياً:
                </p>
                <textarea
                  rows={5}
                  value={pasteText}
                  onChange={(e) => setPasteText(e.target.value)}
                  placeholder="الشاشة: 6.7 AMOLED 120Hz&#10;المعالج: Snapdragon 7 Gen 3&#10;البطارية: 5000 mAh&#10;الشحن: 67W"
                  className="input-flat w-full p-3 text-xs bg-white"
                />
                <button
                  type="button"
                  onClick={handleApplyPastedSpecs}
                  className="btn-primary px-4 py-2 text-xs font-bold gap-1.5 cursor-pointer"
                >
                  <ClipboardPaste className="w-3.5 h-3.5" />
                  استخراج وتعبئة الحقول فوراً
                </button>
              </div>
            ) : null}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <label className="space-y-1">
              <span className="text-xs font-bold text-[#5B6B7F]">اسم الهاتف *</span>
              <input
                type="text"
                required
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className="input-flat w-full px-3.5 py-2 text-sm font-latin"
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-bold text-[#5B6B7F]">الرابط اللطيف (slug)</span>
              <input
                type="text"
                value={editing.slug}
                onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                placeholder="samsung-galaxy-s25-ultra"
                dir="ltr"
                className="input-flat w-full px-3.5 py-2 text-sm font-latin"
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-bold text-[#5B6B7F]">الشركة *</span>
              <select
                required
                value={editing.brandId}
                onChange={(e) => setEditing({ ...editing, brandId: e.target.value })}
                className="input-flat w-full px-3.5 py-2 text-sm"
              >
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.nameAr} ({b.name})
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-xs font-bold text-[#5B6B7F]">رمز الموديل</span>
              <input
                type="text"
                value={editing.modelCode}
                onChange={(e) => setEditing({ ...editing, modelCode: e.target.value })}
                dir="ltr"
                className="input-flat w-full px-3.5 py-2 text-sm font-latin"
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-bold text-[#5B6B7F]">سنة الإصدار</span>
              <input
                type="number"
                min="2015"
                max="2040"
                value={editing.releaseYear}
                onChange={(e) => setEditing({ ...editing, releaseYear: e.target.value })}
                className="input-flat w-full px-3.5 py-2 text-sm tabular-nums"
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-bold text-[#5B6B7F]">الحالة</span>
              <select
                value={editing.status}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    status: e.target.value === 'published' ? 'published' : 'draft',
                  })
                }
                className="input-flat w-full px-3.5 py-2 text-sm font-bold"
              >
                <option value="draft">مسودة (مخفي عن الزوار)</option>
                <option value="published">منشور (ظاهر للزوار)</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="surface-muted p-4 space-y-3">
              <label className="flex items-center gap-2.5 text-sm font-bold text-[#1E293B] cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.isFeatured}
                  onChange={(e) => setEditing({ ...editing, isFeatured: e.target.checked })}
                  className="w-4 h-4 accent-[#0B3B60]"
                />
                <span>إظهار في قسم «الأكثر طلباً»</span>
              </label>
              <label className="flex items-center gap-3">
                <span className="text-xs text-[#5B6B7F] shrink-0">ترتيب العرض اليدوي</span>
                <input
                  type="number"
                  min="0"
                  max="10000"
                  value={editing.featuredOrder}
                  onChange={(e) => setEditing({ ...editing, featuredOrder: e.target.value })}
                  className="input-flat w-28 px-3 py-1.5 text-sm tabular-nums"
                />
              </label>
            </div>

            <div className="surface-muted p-4 space-y-2.5">
              <span className="text-xs font-bold text-[#5B6B7F] block">تصنيف الاستخدام</span>
              <div className="flex flex-wrap gap-2">
                {(['camera', 'gaming', 'battery', 'daily'] as UsageTag[]).map((tag) => {
                  const active = editing.usageTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleUsage(tag)}
                      className={`px-3.5 py-1.5 text-xs font-bold cursor-pointer ${
                        active ? 'btn-primary' : 'btn-outline'
                      }`}
                    >
                      {USAGE_LABELS[tag]}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="surface-muted p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-[#1E293B]">التسعير بالجنيه السوداني</h4>
              <span className="text-sm font-bold text-[#0B3B60] tabular-nums">
                معاينة السعر المعروض: {formatSdg(previewSdg)}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <label className="space-y-1">
                <span className="text-xs text-[#5B6B7F]">مصدر السعر</span>
                <select
                  value={editing.priceSource}
                  onChange={(e) =>
                    setEditing({ ...editing, priceSource: e.target.value as PriceSource })
                  }
                  className="input-flat w-full px-3 py-2 text-sm"
                >
                  <option value="none">غير محدد</option>
                  <option value="auto">محسوب (دولار × سعر الصرف)</option>
                  <option value="manual">إدخال يدوي بالجنيه</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-xs text-[#5B6B7F]">السعر بالدولار ($)</span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={editing.usdPrice}
                  onChange={(e) => setEditing({ ...editing, usdPrice: e.target.value })}
                  className="input-flat w-full px-3 py-2 text-sm tabular-nums"
                />
              </label>

              <label className="space-y-1">
                <span className="text-xs text-[#5B6B7F]">سعر يدوي بالجنيه (SDG)</span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={editing.manualSdgPrice}
                  onChange={(e) => setEditing({ ...editing, manualSdgPrice: e.target.value })}
                  className="input-flat w-full px-3 py-2 text-sm tabular-nums"
                />
              </label>

              <label className="space-y-1">
                <span className="text-xs text-[#5B6B7F]">ملاحظة سجل السعر</span>
                <input
                  type="text"
                  value={editing.priceNote}
                  onChange={(e) => setEditing({ ...editing, priceNote: e.target.value })}
                  placeholder="مثال: تحديث السوق"
                  className="input-flat w-full px-3 py-2 text-sm"
                />
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
            <div className="md:col-span-8 space-y-3">
              <label className="space-y-1 block">
                <span className="text-xs font-bold text-[#5B6B7F]">
                  روابط الصور (https:// فقط — رابط واحد في كل سطر، حتى 6 صور)
                </span>
                <textarea
                  rows={3}
                  dir="ltr"
                  value={editing.imagesText}
                  onChange={(e) => setEditing({ ...editing, imagesText: e.target.value })}
                  placeholder="https://i.ibb.co/..."
                  className="input-flat w-full p-3 text-sm font-latin"
                />
              </label>
              <label className="space-y-1 block">
                <span className="text-xs font-bold text-[#5B6B7F]">وصف الصورة (alt)</span>
                <input
                  type="text"
                  value={editing.imageAlt}
                  onChange={(e) => setEditing({ ...editing, imageAlt: e.target.value })}
                  className="input-flat w-full px-3.5 py-2 text-sm"
                />
              </label>
            </div>
            <div className="md:col-span-4 border border-[#E2E8F0] bg-[#F4F6F9] rounded overflow-hidden aspect-[4/3]">
              <SmartImage
                src={parseCsvLines(editing.imagesText, 1, 500)[0] || FALLBACK_PHONE_IMAGE}
                alt="معاينة صورة الهاتف"
                className="w-full h-full"
              />
            </div>
          </div>

          <label className="space-y-1.5 block">
            <span className="text-xs font-bold text-[#5B6B7F]">ملخص قصير عن الهاتف</span>
            <textarea
              rows={3}
              value={editing.summary}
              onChange={(e) => setEditing({ ...editing, summary: e.target.value })}
              className="input-flat w-full p-3 text-sm"
            />
          </label>

          <div className="space-y-3">
            <h4 className="text-sm font-bold text-[#1E293B]">المواصفات الكاملة</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {SPEC_LABELS.map(({ key, label }) => (
                <label key={key} className="space-y-1">
                  <span className="text-xs text-[#5B6B7F]">{label}</span>
                  <input
                    type="text"
                    value={editing.specs[key] || ''}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        specs: { ...editing.specs, [key]: e.target.value },
                      })
                    }
                    className="input-flat w-full px-3 py-2 text-sm"
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="space-y-1">
              <span className="text-xs font-bold text-[#5B6B7F]">المميزات (ميزة في كل سطر)</span>
              <textarea
                rows={4}
                value={editing.prosText}
                onChange={(e) => setEditing({ ...editing, prosText: e.target.value })}
                className="input-flat w-full p-3 text-sm"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-bold text-[#5B6B7F]">العيوب (عيب في كل سطر)</span>
              <textarea
                rows={4}
                value={editing.consText}
                onChange={(e) => setEditing({ ...editing, consText: e.target.value })}
                className="input-flat w-full p-3 text-sm"
              />
            </label>
          </div>

          {phones.length > 1 ? (
            <div className="space-y-2">
              <span className="text-xs font-bold text-[#5B6B7F] block">
                البدائل المقترحة (حتى 6 هواتف)
              </span>
              <div className="flex flex-wrap gap-2">
                {phones
                  .filter((p) => p.id !== editing.id)
                  .slice(0, 30)
                  .map((p) => {
                    const selected = editing.alternativePhoneIds.includes(p.id);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => toggleAlt(p.id)}
                        className={`px-3 py-1.5 text-xs font-latin font-bold cursor-pointer ${
                          selected ? 'btn-primary' : 'btn-outline'
                        }`}
                      >
                        {p.name}
                      </button>
                    );
                  })}
              </div>
            </div>
          ) : null}

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="btn-primary px-6 py-2.5 text-sm font-bold cursor-pointer disabled:opacity-50"
            >
              {saving ? 'جارٍ الحفظ...' : 'حفظ الهاتف'}
            </button>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="btn-outline px-5 py-2.5 text-sm font-bold cursor-pointer"
            >
              إلغاء
            </button>
          </div>
        </form>
      ) : null}

      {historyPhone ? (
        <div className="card-flat p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#1E293B]">
              سجل أسعار <span className="font-latin">{historyPhone.name}</span>
            </h3>
            <button
              type="button"
              onClick={() => setHistoryPhone(null)}
              className="btn-outline w-9 h-9 cursor-pointer"
              aria-label="إغلاق السجل"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {historyEntries.length > 0 ? (
            <div className="space-y-2 text-sm">
              {historyEntries.map((h) => (
                <div
                  key={h.id}
                  className="surface-muted px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 tabular-nums"
                >
                  <span className="font-bold text-[#0B3B60]">{formatSdg(h.computedSdgPrice)}</span>
                  <span className="text-xs text-[#5B6B7F]">
                    {h.priceSource === 'manual' ? 'يدوي' : h.usdPrice ? formatUsd(h.usdPrice) : '—'}
                    {h.exchangeRate ? ` × ${formatNumber(h.exchangeRate)}` : ''}
                  </span>
                  <span className="text-xs text-[#5B6B7F]">{h.note || '—'}</span>
                  <span className="text-xs text-[#5B6B7F]">{formatArabicDate(h.recordedAt)}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[#5B6B7F]">لا توجد إدخالات مسجلة لهذا الهاتف بعد.</p>
          )}
        </div>
      ) : null}

      <div className="space-y-2.5">
        {visiblePhones.map((p) => {
          const brand = brands.find((b) => b.id === p.brandId);
          const sdg = computePhoneSdgPrice(p, exchangeRate);
          return (
            <div
              key={p.id}
              className="card-flat p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="border border-[#E2E8F0] bg-[#F4F6F9] w-14 h-11 rounded overflow-hidden shrink-0">
                  <SmartImage
                    src={p.images[0] || FALLBACK_PHONE_IMAGE}
                    alt={p.name}
                    className="w-full h-full"
                  />
                </div>
                <div className="min-w-0">
                  <h4 className="font-bold text-[#1E293B] font-latin text-sm sm:text-base truncate">
                    {p.name}
                  </h4>
                  <p className="text-xs text-[#5B6B7F] flex flex-wrap items-center gap-2 tabular-nums">
                    <span>{brand?.nameAr || p.brandId}</span>
                    <span aria-hidden="true">·</span>
                    <span className={p.status === 'published' ? 'text-[#0B3B60] font-bold' : ''}>
                      {p.status === 'published' ? 'منشور' : 'مسودة'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{formatSdg(sdg)}</span>
                    {p.isFeatured ? (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#8C5100] font-bold">مميّز #{p.featuredOrder}</span>
                      </>
                    ) : null}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {p.status === 'draft' ? (
                  <button
                    type="button"
                    onClick={() => void handleQuickPublishPhone(p)}
                    disabled={publishingId === p.id}
                    className="btn-primary px-3 h-9 text-xs font-bold gap-1 cursor-pointer disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {publishingId === p.id ? '...' : 'نشر'}
                  </button>
                ) : (
                  <a
                    href={`/phones/${p.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`معاينة ${p.name}`}
                    className="btn-outline w-9 h-9"
                  >
                    <Eye className="w-4 h-4" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => openHistory(p)}
                  aria-label={`سجل أسعار ${p.name}`}
                  className="btn-outline w-9 h-9 cursor-pointer"
                >
                  <History className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(p)}
                  aria-label={`تعديل ${p.name}`}
                  className="btn-outline w-9 h-9 cursor-pointer"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(p)}
                  aria-label={`حذف ${p.name}`}
                  className="btn-outline w-9 h-9 text-[#B42318] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}

        {visiblePhones.length === 0 ? (
          <div className="surface-muted p-8 text-center text-sm text-[#5B6B7F]">
            لا توجد هواتف في هذا العرض.
          </div>
        ) : null}
      </div>
    </div>
  );
}
