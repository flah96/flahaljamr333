import { useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Eye,
  FileText,
  Image as ImageIcon,
  Pencil,
  Play,
  Plus,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { formatListingPrice } from '../../components/ListingCard';
import { ListingPlaceholder } from '../../components/ListingPlaceholder';
import { SmartImage } from '../../components/SmartImage';
import { VideoEmbed } from '../../components/VideoEmbed';
import {
  LISTING_CATEGORIES,
  LISTING_CATEGORY_LABELS,
  LISTING_TYPE_LABELS,
  SUDAN_CITIES,
} from '../../lib/constants';
import { sanitizeId } from '../../lib/format';
import { getVideoThumbnail } from '../../lib/mediaUtils';
import {
  deleteAllListingsAdmin,
  deleteListing,
  saveListing,
} from '../../lib/listingsFirestoreService';
import type {
  CustomSection,
  Listing,
  ListingCategory,
  ListingCurrency,
  ListingType,
} from '../../types';

interface Props {
  listings: Listing[];
  sections: CustomSection[];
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
  sectionId: string;
  price: string;
  currency: ListingCurrency;
  imageUrl: string;
  videoUrl: string;
  extraImagesText: string;
  status: 'draft' | 'published';
}

function emptyListingForm(
  preset: 'listing' | 'post' | 'image' | 'video' = 'post',
  defaultSectionId = '',
): ListingForm {
  if (preset === 'listing') {
    return {
      id: '',
      sourceName: 'سدنويا',
      externalUrl: '',
      title: '',
      description: '',
      category: 'realestate',
      listingType: 'sale',
      city: 'الخرطوم',
      sectionId: defaultSectionId,
      price: '',
      currency: 'SDG',
      imageUrl: '',
      videoUrl: '',
      extraImagesText: '',
      status: 'published',
    };
  }
  return {
    id: '',
    sourceName: 'سدنويا',
    externalUrl: '',
    title: '',
    description: '',
    category: 'general',
    listingType: 'post',
    city: 'الخرطوم',
    sectionId: defaultSectionId,
    price: '',
    currency: 'SDG',
    imageUrl: '',
    videoUrl: '',
    extraImagesText: '',
    status: 'published',
  };
}

function parseExtraImageUrls(raw: string): string[] {
  return raw
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.startsWith('https://') && line.length <= 500)
    .slice(0, 8);
}

export function AdminListingsTab({ listings, sections, onChanged, onNotify }: Props) {
  const [filterStatus, setFilterStatus] = useState<'all' | 'published' | 'draft'>('all');
  const [editing, setEditing] = useState<ListingForm | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [formMode, setFormMode] = useState<'listing' | 'post' | 'image' | 'video'>('post');
  const [saving, setSaving] = useState(false);
  const [publishingId, setPublishingId] = useState<string | null>(null);
  const [publishingAll, setPublishingAll] = useState(false);
  const [clearingAll, setClearingAll] = useState(false);

  const visible = listings.filter((l) =>
    filterStatus === 'all' ? true : l.status === filterStatus,
  );
  const drafts = listings.filter((l) => l.status === 'draft');

  const openNew = (preset: 'listing' | 'post' | 'image' | 'video') => {
    setFormMode(preset);
    setIsNew(true);
    setEditing(emptyListingForm(preset, sections[0]?.id || ''));
  };

  const openEdit = (l: Listing) => {
    setFormMode(
      l.videoUrl ? 'video' : l.listingType === 'post' ? (l.imageUrl ? 'image' : 'post') : 'listing',
    );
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
      sectionId: l.sectionId || '',
      price: l.price !== null ? String(l.price) : '',
      currency: l.currency,
      imageUrl: l.imageUrl,
      videoUrl: l.videoUrl || '',
      extraImagesText: (l.mediaUrls || []).filter((u) => u !== l.imageUrl).join('\n'),
      status: l.status,
    });
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.title.trim()) return;
    setSaving(true);
    try {
      const id = isNew
        ? sanitizeId(`post-${Date.now()}-${editing.title.slice(0, 16)}`)
        : editing.id;
      const priceNum = editing.price.trim() ? Number(editing.price) : null;
      const cleanVideo = editing.videoUrl.trim();
      const cleanImage = editing.imageUrl.trim() || getVideoThumbnail(cleanVideo);
      const extraImages = parseExtraImageUrls(editing.extraImagesText);
      const mediaUrls = [
        ...(cleanImage && cleanImage.startsWith('https://') ? [cleanImage] : []),
        ...extraImages,
      ]
        .filter((u, idx, arr) => arr.indexOf(u) === idx)
        .slice(0, 8);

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
          sectionId: editing.sectionId,
          price: priceNum !== null && Number.isFinite(priceNum) ? priceNum : null,
          currency: editing.currency,
          imageUrl: cleanImage,
          videoUrl: cleanVideo,
          mediaUrls,
          status: editing.status,
        },
        isNew,
      );
      const publishedNow = editing.status === 'published';
      setEditing(null);
      await onChanged();
      onNotify(
        isNew
          ? publishedNow
            ? 'تمت الإضافة والنشر مباشرة على الموقع.'
            : 'تم الحفظ كمسودة.'
          : publishedNow
            ? 'تم تحديث المحتوى ونشره على الموقع.'
            : 'تم تحديث المسودة.',
      );
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'تعذر الحفظ.');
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
          sectionId: l.sectionId || '',
          price: l.price,
          currency: l.currency,
          imageUrl: l.imageUrl,
          videoUrl: l.videoUrl,
          mediaUrls: l.mediaUrls,
          status: 'published',
        },
        false,
      );
      await onChanged();
      onNotify(`تم نشر "${l.title}" بنجاح.`);
    } catch {
      onNotify('تعذر النشر.');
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
            sectionId: l.sectionId || '',
            price: l.price,
            currency: l.currency,
            imageUrl: l.imageUrl,
            videoUrl: l.videoUrl,
            mediaUrls: l.mediaUrls,
            status: 'published',
          },
          false,
        );
      }
      await onChanged();
      onNotify(`تم نشر ${drafts.length} عنصر بنجاح.`);
    } catch {
      onNotify('تعذر نشر بعض العناصر.');
    } finally {
      setPublishingAll(false);
    }
  };

  const handleDelete = async (l: Listing) => {
    if (!window.confirm(`حذف "${l.title}"؟`)) return;
    try {
      await deleteListing(l.id);
      await onChanged();
      onNotify('تم الحذف.');
    } catch {
      onNotify('تعذر الحذف.');
    }
  };

  const handleClearAll = async () => {
    if (listings.length === 0) return;
    if (
      !window.confirm(
        `هل تريد تفريغ جميع المحتوى الحالي (${listings.length} عنصر) نهائياً؟ لا يمكن التراجع عن هذا الإجراء.`,
      )
    ) {
      return;
    }
    setClearingAll(true);
    try {
      const removed = await deleteAllListingsAdmin();
      await onChanged();
      onNotify(`تم تفريغ الموقع وحذف ${removed} عنصر.`);
    } catch {
      onNotify('تعذر تفريغ المحتوى الحالي.');
    } finally {
      setClearingAll(false);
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
          {listings.length > 0 ? (
            <button
              type="button"
              onClick={() => void handleClearAll()}
              disabled={clearingAll}
              className="btn-outline px-4 py-2 text-xs sm:text-sm font-bold gap-1.5 text-[#B42318] cursor-pointer disabled:opacity-50"
            >
              <Trash2 className="w-4 h-4" />
              {clearingAll ? 'جارٍ التفريغ...' : 'تفريغ المحتوى الحالي'}
            </button>
          ) : null}
        </div>
      </div>

      {/* Quick publish toolbar for text posts, images, videos, and classified ads */}
      <div className="surface-muted p-3.5 sm:p-4 flex flex-wrap items-center gap-2">
        <span className="text-xs font-bold text-[#5B6B7F] ml-1">إضافة ونشر مباشر:</span>
        <button
          type="button"
          onClick={() => openNew('post')}
          className="btn-primary px-3.5 py-2 text-xs font-bold gap-1.5 cursor-pointer"
        >
          <FileText className="w-3.5 h-3.5" />
          منشور نصي
        </button>
        <button
          type="button"
          onClick={() => openNew('image')}
          className="btn-primary px-3.5 py-2 text-xs font-bold gap-1.5 cursor-pointer"
        >
          <ImageIcon className="w-3.5 h-3.5" />
          صور ومنشور
        </button>
        <button
          type="button"
          onClick={() => openNew('video')}
          className="btn-amber px-3.5 py-2 text-xs font-bold gap-1.5 cursor-pointer"
        >
          <Video className="w-3.5 h-3.5" />
          فيديو (يوتيوب أو غيره)
        </button>
        <button
          type="button"
          onClick={() => openNew('listing')}
          className="btn-outline px-3.5 py-2 text-xs font-bold gap-1.5 cursor-pointer bg-white"
        >
          <Plus className="w-3.5 h-3.5" />
          إعلان بيع / إيجار
        </button>
      </div>

      {editing ? (
        <form onSubmit={handleSave} className="card-flat p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-[#E2E8F0]">
            <h3 className="text-lg font-bold text-[#1E293B]">
              {isNew
                ? formMode === 'video'
                  ? 'نشر فيديو جديد'
                  : formMode === 'image'
                    ? 'نشر صور جديدة'
                    : formMode === 'post'
                      ? 'نشر منشور نصي جديد'
                      : 'إضافة إعلان جديد'
                : `تعديل: ${editing.title}`}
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
              <span className="text-xs font-bold text-[#5B6B7F]">العنوان *</span>
              <input
                type="text"
                required
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                placeholder="اكتب عنوان المنشور أو الفيديو أو الإعلان"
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
              <span className="text-xs font-bold text-[#5B6B7F]">نوع الأيقونة الافتراضية</span>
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
              <span className="text-xs font-bold text-[#5B6B7F]">النوع</span>
              <select
                value={editing.listingType}
                onChange={(e) =>
                  setEditing({ ...editing, listingType: e.target.value as ListingType })
                }
                className="input-flat w-full px-3.5 py-2 text-sm"
              >
                <option value="post">منشور (نص / صور / فيديو)</option>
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

            {editing.listingType !== 'post' ? (
              <>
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
              </>
            ) : null}

            <label className="space-y-1">
              <span className="text-xs font-bold text-[#5B6B7F]">حالة النشر</span>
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
                <option value="published">نشر مباشر على الموقع</option>
                <option value="draft">حفظ كمسودة</option>
              </select>
            </label>

            <label className="space-y-1 sm:col-span-2 lg:col-span-3">
              <span className="text-xs font-bold text-[#5B6B7F]">
                رابط الفيديو (يوتيوب، فيميو، تيك توك، فيسبوك، أو ملف mp4 مباشر)
              </span>
              <input
                type="url"
                dir="ltr"
                value={editing.videoUrl}
                onChange={(e) => setEditing({ ...editing, videoUrl: e.target.value })}
                placeholder="https://www.youtube.com/watch?v=..."
                className="input-flat w-full px-3.5 py-2 text-sm font-latin"
              />
            </label>

            {editing.videoUrl.trim().startsWith('https://') ? (
              <div className="sm:col-span-2 lg:col-span-3">
                <VideoEmbed url={editing.videoUrl} title={editing.title || 'معاينة الفيديو'} />
              </div>
            ) : null}

            <label className="space-y-1 sm:col-span-2">
              <span className="text-xs font-bold text-[#5B6B7F]">رابط الصورة الرئيسية من أي موقع (https://)</span>
              <input
                type="url"
                dir="ltr"
                value={editing.imageUrl}
                onChange={(e) => setEditing({ ...editing, imageUrl: e.target.value })}
                placeholder="https://..."
                className="input-flat w-full px-3.5 py-2 text-sm font-latin"
              />
              <span className="block text-[11px] text-[#5B6B7F]">
                ملاحظة: يمكن إضافة الصور حالياً عبر رابط مباشر يبدأ بـ https:// — الرفع المباشر لملفات الصور من الهاتف يحتاج إلى تفعيل مساحة تخزين سحابية للملفات (غير مفعّلة حالياً على قاعدة البيانات).
              </span>
            </label>

            <label className="space-y-1">
              <span className="text-xs font-bold text-[#5B6B7F]">رابط خارجي للمصدر (اختياري)</span>
              <input
                type="url"
                dir="ltr"
                value={editing.externalUrl}
                onChange={(e) => setEditing({ ...editing, externalUrl: e.target.value })}
                placeholder="https://..."
                className="input-flat w-full px-3.5 py-2 text-sm font-latin"
              />
            </label>

            {editing.imageUrl.trim().startsWith('https://') ? (
              <div className="sm:col-span-2 lg:col-span-3">
                <div className="w-40 aspect-[4/3] rounded overflow-hidden border border-[#E2E8F0] bg-[#F4F6F9]">
                  <SmartImage
                    src={editing.imageUrl}
                    alt="معاينة الصورة"
                    fallbackNode={<ListingPlaceholder category={editing.category} />}
                    className="w-full h-full"
                  />
                </div>
              </div>
            ) : null}

            <label className="space-y-1 sm:col-span-2 lg:col-span-3">
              <span className="text-xs font-bold text-[#5B6B7F]">
                صور إضافية (اختياري — رابط https:// واحد في كل سطر، حتى 8 صور)
              </span>
              <textarea
                rows={3}
                dir="ltr"
                value={editing.extraImagesText}
                onChange={(e) => setEditing({ ...editing, extraImagesText: e.target.value })}
                placeholder={'https://example.com/photo-1.jpg\nhttps://example.com/photo-2.jpg'}
                className="input-flat w-full p-3 text-xs font-latin"
              />
            </label>
          </div>

          <label className="space-y-1 block">
            <span className="text-xs font-bold text-[#5B6B7F]">النص والتفاصيل</span>
            <textarea
              rows={5}
              value={editing.description}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              placeholder="اكتب نص المنشور أو وصف الفيديو أو تفاصيل الإعلان..."
              className="input-flat w-full p-3 text-sm"
            />
          </label>

          <button
            type="submit"
            disabled={saving}
            className="btn-primary px-6 py-2.5 text-sm font-bold cursor-pointer disabled:opacity-50"
          >
            {saving
              ? 'جارٍ الحفظ والنشر...'
              : editing.status === 'published'
                ? 'نشر الآن على الموقع'
                : 'حفظ كمسودة'}
          </button>
        </form>
      ) : null}

      <div className="space-y-2.5">
        {visible.map((l) => {
          const thumb = l.imageUrl || l.mediaUrls?.[0] || getVideoThumbnail(l.videoUrl) || '';
          const assignedSection = sections.find((s) => s.id === l.sectionId);
          return (
            <div
              key={l.id}
              className="card-flat p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="border border-[#E2E8F0] bg-[#F4F6F9] w-14 h-11 rounded overflow-hidden shrink-0 relative">
                  <SmartImage
                    src={thumb}
                    alt={l.title}
                    fallbackNode={<ListingPlaceholder category={l.category} compact />}
                    className="w-full h-full"
                  />
                  {l.videoUrl ? (
                    <span className="absolute inset-0 bg-black/30 flex items-center justify-center">
                      <Play className="w-4 h-4 fill-white text-white" />
                    </span>
                  ) : null}
                </div>
                <div className="min-w-0">
                  <h4 className="font-bold text-[#1E293B] text-sm sm:text-base truncate">
                    {l.title}
                  </h4>
                  <p className="text-xs text-[#5B6B7F] flex flex-wrap items-center gap-2 tabular-nums">
                    {assignedSection ? (
                      <span className="px-2 py-0.5 rounded bg-[#0B3B60] text-white font-bold text-[11px]">
                        {assignedSection.name}
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded bg-[#F4F6F9] text-[#5B6B7F] text-[11px]">
                        بدون قسم
                      </span>
                    )}
                    <span>{l.city}</span>
                    <span aria-hidden="true">·</span>
                    <span>{LISTING_TYPE_LABELS[l.listingType]}</span>
                    {l.listingType !== 'post' || (l.price !== null && l.price > 0) ? (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-bold text-[#0B3B60]">
                          {formatListingPrice(l.price, l.currency)}
                        </span>
                      </>
                    ) : null}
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
          );
        })}

        {visible.length === 0 ? (
          <div className="surface-muted p-8 text-center text-sm text-[#5B6B7F]">
            لا توجد منشورات أو إعلانات في هذا العرض بعد.
          </div>
        ) : null}
      </div>
    </div>
  );
}
