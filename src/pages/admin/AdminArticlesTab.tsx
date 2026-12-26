import { useState } from 'react';
import { CheckCircle2, Pencil, Plus, Trash2, X } from 'lucide-react';
import { deleteArticle, saveArticle } from '../../lib/firestoreService';
import { sanitizeId, slugifyLatin } from '../../lib/format';
import type { Article, ArticleType, Phone } from '../../types';

interface Props {
  articles: Article[];
  phones: Phone[];
  onChanged: () => Promise<void>;
  onNotify: (msg: string) => void;
}

interface ArticleForm {
  id: string;
  slug: string;
  title: string;
  type: ArticleType;
  excerpt: string;
  content: string;
  coverImageUrl: string;
  coverImageAlt: string;
  relatedPhoneId: string;
  status: 'draft' | 'published';
  authorName: string;
}

export function AdminArticlesTab({ articles, phones, onChanged, onNotify }: Props) {
  const [editing, setEditing] = useState<ArticleForm | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [publishingId, setPublishingId] = useState<string | null>(null);
  const [publishingAll, setPublishingAll] = useState(false);

  const draftArticles = articles.filter((a) => a.status === 'draft');

  const handleQuickPublishArticle = async (a: Article) => {
    setPublishingId(a.id);
    try {
      await saveArticle(
        {
          id: a.id,
          slug: a.slug,
          title: a.title,
          type: a.type,
          excerpt: a.excerpt,
          content: a.content,
          coverImageUrl: a.coverImageUrl,
          coverImageAlt: a.coverImageAlt || a.title,
          relatedPhoneId: a.relatedPhoneId,
          status: 'published',
          authorName: a.authorName,
        },
        false,
      );
      await onChanged();
      onNotify(`تم نشر "${a.title}" بنجاح.`);
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'تعذر النشر.');
    } finally {
      setPublishingId(null);
    }
  };

  const handlePublishAllDraftArticles = async () => {
    if (draftArticles.length === 0) return;
    if (!window.confirm(`هل تريد نشر ${draftArticles.length} مسودة الآن؟`)) return;
    setPublishingAll(true);
    try {
      for (const a of draftArticles) {
        await saveArticle(
          {
            id: a.id,
            slug: a.slug,
            title: a.title,
            type: a.type,
            excerpt: a.excerpt,
            content: a.content,
            coverImageUrl: a.coverImageUrl,
            coverImageAlt: a.coverImageAlt || a.title,
            relatedPhoneId: a.relatedPhoneId,
            status: 'published',
            authorName: a.authorName,
          },
          false,
        );
      }
      await onChanged();
      onNotify(`تم نشر ${draftArticles.length} مقال/مراجعة بنجاح.`);
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'تعذر نشر بعض المسودات.');
    } finally {
      setPublishingAll(false);
    }
  };

  const openNew = () => {
    setIsNew(true);
    setEditing({
      id: '',
      slug: '',
      title: '',
      type: 'article',
      excerpt: '',
      content: '',
      coverImageUrl: '',
      coverImageAlt: '',
      relatedPhoneId: '',
      status: 'draft',
      authorName: 'سدنويا',
    });
  };

  const openEdit = (a: Article) => {
    setIsNew(false);
    setEditing({
      id: a.id,
      slug: a.slug,
      title: a.title,
      type: a.type,
      excerpt: a.excerpt,
      content: a.content,
      coverImageUrl: a.coverImageUrl,
      coverImageAlt: a.coverImageAlt,
      relatedPhoneId: a.relatedPhoneId,
      status: a.status,
      authorName: a.authorName,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.title.trim()) return;
    setSaving(true);
    try {
      const id = isNew ? sanitizeId(editing.id || editing.slug || `art-${Date.now()}`) : editing.id;
      await saveArticle(
        {
          id,
          slug: slugifyLatin(editing.slug || id),
          title: editing.title,
          type: editing.type,
          excerpt: editing.excerpt,
          content: editing.content,
          coverImageUrl: editing.coverImageUrl,
          coverImageAlt: editing.coverImageAlt || editing.title,
          relatedPhoneId: editing.relatedPhoneId,
          status: editing.status,
          authorName: editing.authorName,
        },
        isNew,
      );
      setEditing(null);
      await onChanged();
      onNotify('تم حفظ المقال/المراجعة بنجاح.');
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'تعذر الحفظ.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (a: Article) => {
    if (!window.confirm(`حذف "${a.title}"؟`)) return;
    try {
      await deleteArticle(a.id);
      await onChanged();
      onNotify('تم الحذف.');
    } catch {
      onNotify('تعذر الحذف.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap justify-end gap-2">
        {draftArticles.length > 0 ? (
          <button
            type="button"
            onClick={() => void handlePublishAllDraftArticles()}
            disabled={publishingAll}
            className="btn-amber px-4 py-2 text-sm font-bold gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <CheckCircle2 className="w-4 h-4" />
            {publishingAll ? 'جارٍ النشر...' : `نشر ${draftArticles.length} مسودة`}
          </button>
        ) : null}
        <button
          type="button"
          onClick={openNew}
          className="btn-primary px-5 py-2 text-sm font-bold gap-2 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          إضافة مقال أو مراجعة
        </button>
      </div>

      {editing ? (
        <form onSubmit={handleSave} className="card-flat p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-[#E2E8F0]">
            <h3 className="text-lg font-bold text-[#1E293B]">
              {isNew ? 'إضافة محتوى جديد' : `تعديل: ${editing.title}`}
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
                className="input-flat w-full px-3.5 py-2 text-sm"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-bold text-[#5B6B7F]">النوع</span>
              <select
                value={editing.type}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    type: e.target.value === 'review' ? 'review' : 'article',
                  })
                }
                className="input-flat w-full px-3.5 py-2 text-sm"
              >
                <option value="article">مقال</option>
                <option value="review">مراجعة منتج</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-xs font-bold text-[#5B6B7F]">الرابط اللطيف (slug لاتيني)</span>
              <input
                type="text"
                dir="ltr"
                value={editing.slug}
                onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                placeholder="how-to-choose-phone"
                className="input-flat w-full px-3.5 py-2 text-sm font-latin"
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
                <option value="draft">مسودة</option>
                <option value="published">منشور</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-xs font-bold text-[#5B6B7F]">هاتف مرتبط (اختياري)</span>
              <select
                value={editing.relatedPhoneId}
                onChange={(e) => setEditing({ ...editing, relatedPhoneId: e.target.value })}
                className="input-flat w-full px-3.5 py-2 text-sm"
              >
                <option value="">بدون</option>
                {phones.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 sm:col-span-2">
              <span className="text-xs font-bold text-[#5B6B7F]">رابط صورة الغلاف (https://)</span>
              <input
                type="url"
                dir="ltr"
                value={editing.coverImageUrl}
                onChange={(e) => setEditing({ ...editing, coverImageUrl: e.target.value })}
                className="input-flat w-full px-3.5 py-2 text-sm font-latin"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-bold text-[#5B6B7F]">اسم الكاتب</span>
              <input
                type="text"
                value={editing.authorName}
                onChange={(e) => setEditing({ ...editing, authorName: e.target.value })}
                className="input-flat w-full px-3.5 py-2 text-sm"
              />
            </label>
          </div>

          <label className="space-y-1 block">
            <span className="text-xs font-bold text-[#5B6B7F]">مقتطف قصير (لوصف SEO)</span>
            <textarea
              rows={2}
              value={editing.excerpt}
              onChange={(e) => setEditing({ ...editing, excerpt: e.target.value })}
              className="input-flat w-full p-3 text-sm"
            />
          </label>

          <label className="space-y-1 block">
            <span className="text-xs font-bold text-[#5B6B7F]">المحتوى الكامل</span>
            <textarea
              rows={8}
              value={editing.content}
              onChange={(e) => setEditing({ ...editing, content: e.target.value })}
              className="input-flat w-full p-3.5 text-sm leading-relaxed"
            />
          </label>

          <button
            type="submit"
            disabled={saving}
            className="btn-primary px-6 py-2 text-sm font-bold cursor-pointer disabled:opacity-50"
          >
            {saving ? 'جارٍ الحفظ...' : 'حفظ'}
          </button>
        </form>
      ) : null}

      <div className="space-y-2.5">
        {articles.map((a) => (
          <div
            key={a.id}
            className="card-flat p-4 flex items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <h4 className="font-bold text-[#1E293B] truncate">{a.title}</h4>
              <p className="text-xs text-[#5B6B7F]">
                {a.type === 'review' ? 'مراجعة' : 'مقال'} ·{' '}
                <span className={a.status === 'published' ? 'text-[#0B3B60] font-bold' : ''}>
                  {a.status === 'published' ? 'منشور' : 'مسودة'}
                </span>
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {a.status === 'draft' ? (
                <button
                  type="button"
                  onClick={() => void handleQuickPublishArticle(a)}
                  disabled={publishingId === a.id}
                  className="btn-primary px-3 h-9 text-xs font-bold gap-1 cursor-pointer disabled:opacity-50"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {publishingId === a.id ? '...' : 'نشر'}
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => openEdit(a)}
                aria-label={`تعديل ${a.title}`}
                className="btn-outline w-9 h-9 cursor-pointer"
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleDelete(a)}
                aria-label={`حذف ${a.title}`}
                className="btn-outline w-9 h-9 text-[#B42318] cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
        {articles.length === 0 ? (
          <div className="surface-muted p-8 text-center text-sm text-[#5B6B7F]">
            لا توجد مقالات أو مراجعات بعد.
          </div>
        ) : null}
      </div>
    </div>
  );
}
