import { useState } from 'react';
import { Download, Pencil, Plus, Trash2, X } from 'lucide-react';
import { SmartImage } from '../../components/SmartImage';
import { fetchBrandInfoFromWikipedia } from '../../lib/autoFetchService';
import { deleteBrand, saveBrand } from '../../lib/firestoreService';
import { sanitizeId, slugifyLatin } from '../../lib/format';
import type { Brand } from '../../types';

interface Props {
  brands: Brand[];
  onChanged: () => Promise<void>;
  onNotify: (msg: string) => void;
}

interface BrandForm {
  id: string;
  name: string;
  nameAr: string;
  slug: string;
  logoUrl: string;
  parentCompanyName: string;
  parentLogoUrl: string;
  description: string;
  sortOrder: string;
}

export function AdminBrandsTab({ brands, onChanged, onNotify }: Props) {
  const [editing, setEditing] = useState<BrandForm | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [fetchingBrand, setFetchingBrand] = useState(false);

  const handleAutoFetchBrand = async () => {
    if (!editing || !editing.name.trim()) {
      onNotify('أدخل اسم الشركة بالإنجليزية أولاً ثم اضغط جلب.');
      return;
    }
    setFetchingBrand(true);
    try {
      const info = await fetchBrandInfoFromWikipedia(editing.name);
      setEditing((curr) =>
        curr
          ? {
              ...curr,
              logoUrl: info.logoUrl || curr.logoUrl,
              description: info.description || curr.description,
            }
          : null,
      );
      onNotify(`تم جلب بيانات الشركة تلقائياً من: ${info.sourceTitle}`);
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'تعذر جلب بيانات الشركة.');
    } finally {
      setFetchingBrand(false);
    }
  };

  const openNew = () => {
    setIsNew(true);
    setEditing({
      id: '',
      name: '',
      nameAr: '',
      slug: '',
      logoUrl: '',
      parentCompanyName: '',
      parentLogoUrl: '',
      description: '',
      sortOrder: String(brands.length + 1),
    });
  };

  const openEdit = (b: Brand) => {
    setIsNew(false);
    setEditing({
      id: b.id,
      name: b.name,
      nameAr: b.nameAr,
      slug: b.slug,
      logoUrl: b.logoUrl,
      parentCompanyName: b.parentCompanyName,
      parentLogoUrl: b.parentLogoUrl,
      description: b.description,
      sortOrder: String(b.sortOrder),
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.name.trim()) return;
    setSaving(true);
    try {
      await saveBrand(
        {
          id: isNew ? sanitizeId(editing.id || editing.name) : editing.id,
          name: editing.name,
          nameAr: editing.nameAr || editing.name,
          slug: slugifyLatin(editing.slug || editing.name),
          logoUrl: editing.logoUrl,
          parentCompanyName: editing.parentCompanyName,
          parentLogoUrl: editing.parentLogoUrl,
          description: editing.description,
          sortOrder: Number(editing.sortOrder) || 0,
        },
        isNew,
      );
      setEditing(null);
      await onChanged();
      onNotify('تم حفظ الشركة بنجاح.');
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'تعذر حفظ الشركة.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (b: Brand) => {
    if (!window.confirm(`حذف شركة "${b.nameAr}"؟`)) return;
    try {
      await deleteBrand(b.id);
      await onChanged();
      onNotify('تم حذف الشركة.');
    } catch {
      onNotify('تعذر حذف الشركة.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={openNew}
          className="btn-primary px-5 py-2 text-sm font-bold gap-2 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          إضافة شركة
        </button>
      </div>

      {editing ? (
        <form onSubmit={handleSave} className="card-flat p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E2E8F0]">
            <h3 className="text-lg font-bold text-[#1E293B]">
              {isNew ? 'إضافة شركة جديدة' : `تعديل: ${editing.name}`}
            </h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleAutoFetchBrand()}
                disabled={fetchingBrand}
                className="btn-amber px-3.5 py-1.5 text-xs font-bold gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" />
                {fetchingBrand ? 'جارٍ الجلب...' : 'جلب الشعار والوصف تلقائياً'}
              </button>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="btn-outline w-9 h-9 cursor-pointer"
                aria-label="إغلاق"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <label className="space-y-1">
              <span className="text-xs font-bold text-[#5B6B7F]">الاسم بالإنجليزية *</span>
              <input
                type="text"
                required
                dir="ltr"
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className="input-flat w-full px-3.5 py-2 text-sm font-latin"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-bold text-[#5B6B7F]">الاسم بالعربية *</span>
              <input
                type="text"
                required
                value={editing.nameAr}
                onChange={(e) => setEditing({ ...editing, nameAr: e.target.value })}
                className="input-flat w-full px-3.5 py-2 text-sm"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-bold text-[#5B6B7F]">الترتيب</span>
              <input
                type="number"
                value={editing.sortOrder}
                onChange={(e) => setEditing({ ...editing, sortOrder: e.target.value })}
                className="input-flat w-full px-3.5 py-2 text-sm tabular-nums"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-bold text-[#5B6B7F]">رابط شعار الشركة (https://)</span>
              <input
                type="url"
                dir="ltr"
                value={editing.logoUrl}
                onChange={(e) => setEditing({ ...editing, logoUrl: e.target.value })}
                className="input-flat w-full px-3.5 py-2 text-sm font-latin"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-bold text-[#5B6B7F]">اسم الشركة الأم</span>
              <input
                type="text"
                value={editing.parentCompanyName}
                onChange={(e) => setEditing({ ...editing, parentCompanyName: e.target.value })}
                className="input-flat w-full px-3.5 py-2 text-sm"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-bold text-[#5B6B7F]">رابط شعار الشركة الأم (https://)</span>
              <input
                type="url"
                dir="ltr"
                value={editing.parentLogoUrl}
                onChange={(e) => setEditing({ ...editing, parentLogoUrl: e.target.value })}
                className="input-flat w-full px-3.5 py-2 text-sm font-latin"
              />
            </label>
          </div>

          <label className="space-y-1 block">
            <span className="text-xs font-bold text-[#5B6B7F]">وصف قصير</span>
            <textarea
              rows={2}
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
            {saving ? 'جارٍ الحفظ...' : 'حفظ الشركة'}
          </button>
        </form>
      ) : null}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {brands.map((b) => (
          <div key={b.id} className="card-flat p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {b.logoUrl ? (
                <SmartImage
                  src={b.logoUrl}
                  alt={b.name}
                  className="w-10 h-10 rounded border border-[#E2E8F0] bg-[#F4F6F9] p-1 shrink-0"
                  objectFit="contain"
                />
              ) : (
                <div className="w-10 h-10 rounded border border-[#E2E8F0] bg-[#E8F1F8] flex items-center justify-center font-latin font-bold text-[#0B3B60] shrink-0">
                  {b.name.slice(0, 1)}
                </div>
              )}
              <div className="min-w-0">
                <h4 className="font-bold text-[#1E293B] truncate">
                  {b.nameAr} <span className="font-latin font-normal text-[#5B6B7F]">({b.name})</span>
                </h4>
                <p className="text-xs text-[#5B6B7F] truncate">
                  {b.parentCompanyName || '—'} · ترتيب #{b.sortOrder}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => openEdit(b)}
                aria-label={`تعديل ${b.name}`}
                className="btn-outline w-9 h-9 cursor-pointer"
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleDelete(b)}
                aria-label={`حذف ${b.name}`}
                className="btn-outline w-9 h-9 text-[#B42318] cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
