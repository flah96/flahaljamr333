import { useState, type FormEvent } from 'react';
import { CheckCircle2, Eye, Pencil, Plus, Trash2, X } from 'lucide-react';
import { formatListingPrice } from '../../components/ListingCard';
import { SmartImage } from '../../components/SmartImage';
import {
  FALLBACK_LISTING_IMAGE,
  LISTING_CATEGORIES,
  LISTING_CATEGORY_LABELS,
  LISTING_TYPE_LABELS,
  SUDAN_CITIES,
} from '../../lib/constants';
import { sanitizeId } from '../../lib/format';
import { deleteListing, saveListing } from '../../lib/listingsFirestoreService';
import type {
  Listing,
  ListingCategory,
  ListingCurrency,
  ListingType,
} from '../../types';

interface Props {
  listings: Listing[];
  onChanged: () => Promise<void>;
  onNotify: (msg: string) => void;
}

interface ListingForm {
  id: string;
  sourceName: string;
  externalUrl: string;
  title: string;
  description: string;
  category: ListingCategory;
  listingType: ListingType;
  city: string;
  price: string;
  currency: ListingCurrency;
  imageUrl: string;
  status: 'draft' | 'published';
}

function emptyListingForm(): ListingForm {
  return {
    id: '',
    sourceName: 'سدنويا',
    externalUrl: '',
    title: '',
    description: '',
    category: 'realestate',
    listingType: 'sale',
    city: 'الخرطوم',
    price: '',
    currency: 'SDG',
    imageUrl: '',
    status: 'published',
  };
}

export function AdminListingsTab({ listings, onChanged, onNotify }: Props) {
  const [filterStatus, setFilterStatus] = useState<'all' | 'published' | 'draft'>('all');
  const [editing, setEditing] = useState<ListingForm | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [publishingId, setPublishingId] = useState<string | null>(null);
  const [publishingAll, setPublishingAll] = useState(false);

  const visible = listings.filter((l) =>
    filterStatus === 'all' ? true : l.status === filterStatus,
  );
  const drafts = listings.filter((l) => l.status === 'draft');

  const openNew = () => {
    setIsNew(true);
    setEditing(emptyListingForm());
  };

  const openEdit = (l: Listing) => {
    setIsNew(false);
    setEditing({
      id: l.id,
      sourceName: l.sourceName,
      externalUrl: l.externalUrl,
      title: l.title,
      description: l.description,
      category: l.category,
      listingType: l.listingType,
      city: l.city,
      price: l.price !== null ? String(l.price) : '',
      currency: l.currency,
      imageUrl: l.imageUrl,
      status: l.status,
    });
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.title.trim()) return;
    setSaving(true);
    try {
      const id = isNew
        ? sanitizeId(`ad-${Date.now()}-${editing.title.slice(0, 20)}`)
        : editing.id;
      const priceNum = editing.price.trim() ? Number(editing.price) : null;
      await saveListing(
        {
          id,
          sourceName: editing.sourceName || 'سدنويا',
          externalUrl: editing.externalUrl,
          title: editing.title,
          description: editing.description,
          category: editing.category,
          listingType: editing.listingType,
          city: editing.city,
          price: priceNum !== null && Number.isFinite(priceNum) ? priceNum : null,
          currency: editing.currency,
          imageUrl: editing.imageUrl,
          status: editing.status,
        },
        isNew,
      );
      setEditing(null);
      await onChanged();
      onNotify(isNew ? 'تمت إضافة الإعلان بنجاح.' : 'تم تحديث الإعلان.');
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'تعذر حفظ الإعلان.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickPublish = async (l: Listing) => {
    setPublishingId(l.id);
    try {
      await saveListing(
        {
          id: l.id,
          feedId: l.feedId,
          externalId: l.externalId,
          sourceName: l.sourceName,
          externalUrl: l.externalUrl,
          title: l.title,
          description: l.description,
          category: l.category,
          listingType: l.listingType,
          city: l.city,
          price: l.price,
          currency: l.currency,
          imageUrl: l.imageUrl,
          status: 'published',
        },
        false,
      );
      await onChanged();
      onNotify(`تم نشر "${l.title}" بنجاح.`);
    } catch {
      onNotify('تعذر نشر الإعلان.');
    } finally {
      setPublishingId(null);
    }
  };

  const handlePublishAll = async () => {
    if (drafts.length === 0) return;
    if (!window.confirm(`هل تريد نشر ${drafts.length} مسودة الآن؟`)) return;
    setPublishingAll(true);
    try {
      for (const l of drafts) {
        await saveListing(
          {
            id: l.id,
            feedId: l.feedId,
            externalId: l.externalId,
            sourceName: l.sourceName,
            externalUrl: l.externalUrl,
            title: l.title,
            description: l.description,
            category: l.category,
            listingType: l.listingType,
            city: l.city,
            price: l.price,
            currency: l.currency,
            imageUrl: l.imageUrl,
            status: 'published',
          },
          false,
        );
      }
      await onChanged();
      onNotify(`تم نشر ${drafts.length} إعلان بنجاح.`);
    } catch {
      onNotify('تعذر نشر بعض الإعلانات.');
    } finally {
      setPublishingAll(false);
    }
  };

  const handleDelete = async (l: Listing) => {
    if (!window.confirm(`حذف الإعلان "${l.title}"؟`)) return;
    try {
      await deleteListing(l.id);
      await onChanged();
      onNotify('تم حذف الإعلان.');
    } catch {
      onNotify('تعذر حذف الإعلان.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'published', 'draft'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFilterStatus(st)}
              className={`px-4 py-2 text-xs font-bold cursor-pointer ${
                filterStatus === st ? 'btn-primary' : 'btn-outline'
              }`}
            >
              {st === 'all'
                ? `الكل (${listings.length})`
                : st === 'published'
                  ? `منشور (${listings.filter((l) => l.status === 'published').length})`
                  : `مسودة (${drafts.length})`}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {drafts.length > 0 ? (
            <button
              type="button"
              onClick={() => void handlePublishAll()}
              disabled={publishingAll}
              className="btn-amber px-4 py-2 text-xs sm:text-sm font-bold gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              {publishingAll ? 'جارٍ النشر...' : `نشر ${drafts.length} مسودة`}
            </button>
          ) : null}
          <button
            type="button"
            onClick={openNew}
            className="btn-primary px-5 py-2 text-xs sm:text-sm font-bold gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            إضافة إعلان
          </button>
        </div>
      </div>

      {editing ? (
        <form onSubmit={handleSave} className="card-flat p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-[#E2E8F0]">
            <h3 className="text-lg font-bold text-[#1E293B]">
              {isNew ? 'إضافة إعلان جديد' : `تعديل: ${editing.title}`}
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
            <label className="space-y-1 sm:col-span-2">
              <span className="text-xs font-bold text-[#5B6B7F]">عنوان الإعلان *</span>
              <input
                type="text"
                required
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className="input-flat w-full px-3.5 py-2 text-sm"
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-bold text-[#5B6B7F]">المصدر *</span>
              <input
                type="text"
                required
                value={editing.sourceName}
                onChange={(e) => setEditing({ ...editing, sourceName: e.target.value })}
                className="input-flat w-full px-3.5 py-2 text-sm"
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-bold text-[#5B6B7F]">القسم</span>
              <select
                value={editing.category}
                onChange={(e) =>
                  setEditing({ ...editing, category: e.target.value as ListingCategory })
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
              <span className="text-xs font-bold text-[#5B6B7F]">نوع العرض</span>
              <select
                value={editing.listingType}
                onChange={(e) =>
                  setEditing({ ...editing, listingType: e.target.value as ListingType })
                }
                className="input-flat w-full px-3.5 py-2 text-sm"
              >
                <option value="sale">بيع</option>
                <option value="rent">إيجار</option>
                <option value="service">خدمة</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-xs font-bold text-[#5B6B7F]">المدينة</span>
              <select
                value={editing.city}
                onChange={(e) => setEditing({ ...editing, city: e.target.value })}
                className="input-flat w-full px-3.5 py-2 text-sm"
              >
                {SUDAN_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-xs font-bold text-[#5B6B7F]">السعر</span>
              <input
                type="number"
                min="0"
                step="any"
                value={editing.price}
                onChange={(e) => setEditing({ ...editing, price: e.target.value })}
                className="input-flat w-full px-3.5 py-2 text-sm tabular-nums"
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-bold text-[#5B6B7F]">العملة</span>
              <select
                value={editing.currency}
                onChange={(e) =>
                  setEditing({ ...editing, currency: e.target.value as ListingCurrency })
                }
                className="input-flat w-full px-3.5 py-2 text-sm"
              >
                <option value="SDG">جنيه سوداني (SDG)</option>
                <option value="USD">دولار أمريكي (USD)</option>
              </select>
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
                <option value="published">منشور</option>
                <option value="draft">مسودة</option>
              </select>
            </label>

            <label className="space-y-1 sm:col-span-2">
              <span className="text-xs font-bold text-[#5B6B7F]">رابط الصورة (https://)</span>
              <input
                type="url"
                dir="ltr"
                value={editing.imageUrl}
                onChange={(e) => setEditing({ ...editing, imageUrl: e.target.value })}
                className="input-flat w-full px-3.5 py-2 text-sm font-latin"
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-bold text-[#5B6B7F]">رابط الإعلان الأصلي (https://)</span>
              <input
                type="url"
                dir="ltr"
                value={editing.externalUrl}
                onChange={(e) => setEditing({ ...editing, externalUrl: e.target.value })}
                className="input-flat w-full px-3.5 py-2 text-sm font-latin"
              />
            </label>
          </div>

          <label className="space-y-1 block">
            <span className="text-xs font-bold text-[#5B6B7F]">التفاصيل</span>
            <textarea
              rows={4}
              value={editing.description}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              className="input-flat w-full p-3 text-sm"
            />
          </label>

          <button
            type="submit"
            disabled={saving}
            className="btn-primary px-6 py-2 text-sm font-bold cursor-pointer disabled:opacity-50"
          >
            {saving ? 'جارٍ الحفظ...' : 'حفظ الإعلان'}
          </button>
        </form>
      ) : null}

      <div className="space-y-2.5">
        {visible.map((l) => (
          <div
            key={l.id}
            className="card-flat p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="border border-[#E2E8F0] bg-[#F4F6F9] w-14 h-11 rounded overflow-hidden shrink-0">
                <SmartImage
                  src={l.imageUrl || FALLBACK_LISTING_IMAGE}
                  alt={l.title}
                  className="w-full h-full"
                />
              </div>
              <div className="min-w-0">
                <h4 className="font-bold text-[#1E293B] text-sm sm:text-base truncate">
                  {l.title}
                </h4>
                <p className="text-xs text-[#5B6B7F] flex flex-wrap items-center gap-2 tabular-nums">
                  <span>{l.city}</span>
                  <span aria-hidden="true">·</span>
                  <span>{LISTING_CATEGORY_LABELS[l.category]}</span>
                  <span aria-hidden="true">·</span>
                  <span>{LISTING_TYPE_LABELS[l.listingType]}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-bold text-[#0B3B60]">
                    {formatListingPrice(l.price, l.currency)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{l.sourceName}</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {l.status === 'draft' ? (
                <button
                  type="button"
                  onClick={() => void handleQuickPublish(l)}
                  disabled={publishingId === l.id}
                  className="btn-primary px-3 h-9 text-xs font-bold gap-1 cursor-pointer disabled:opacity-50"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {publishingId === l.id ? '...' : 'نشر'}
                </button>
              ) : (
                <a
                  href={`/listings/${l.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`معاينة ${l.title}`}
                  className="btn-outline w-9 h-9"
                >
                  <Eye className="w-4 h-4" />
                </a>
              )}
              <button
                type="button"
                onClick={() => openEdit(l)}
                aria-label={`تعديل ${l.title}`}
                className="btn-outline w-9 h-9 cursor-pointer"
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => void handleDelete(l)}
                aria-label={`حذف ${l.title}`}
                className="btn-outline w-9 h-9 text-[#B42318] cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}

        {visible.length === 0 ? (
          <div className="surface-muted p-8 text-center text-sm text-[#5B6B7F]">
            لا توجد إعلانات في هذا العرض بعد.
          </div>
        ) : null}
      </div>
    </div>
  );
}
