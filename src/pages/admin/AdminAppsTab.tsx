import { useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { deleteApp, saveApp } from '../../lib/firestoreService';
import { sanitizeId, slugifyLatin } from '../../lib/format';
import type { AppEntry, AppPlatform } from '../../types';

interface Props {
  apps: AppEntry[];
  onChanged: () => Promise<void>;
  onNotify: (msg: string) => void;
}

interface AppForm {
  id: string;
  slug: string;
  name: string;
  category: string;
  description: string;
  iconUrl: string;
  officialUrl: string;
  platform: AppPlatform;
  status: 'draft' | 'published';
  sortOrder: string;
}

export function AdminAppsTab({ apps, onChanged, onNotify }: Props) {
  const [editing, setEditing] = useState<AppForm | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [saving, setSaving] = useState(false);

  const openNew = () => {
    setIsNew(true);
    setEditing({
      id: '',
      slug: '',
      name: '',
      category: '',
      description: '',
      iconUrl: '',
      officialUrl: '',
      platform: 'Both',
      status: 'draft',
      sortOrder: String(apps.length + 1),
    });
  };

  const openEdit = (a: AppEntry) => {
    setIsNew(false);
    setEditing({
      id: a.id,
      slug: a.slug,
      name: a.name,
      category: a.category,
      description: a.description,
      iconUrl: a.iconUrl,
      officialUrl: a.officialUrl,
      platform: a.platform,
      status: a.status,
      sortOrder: String(a.sortOrder),
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.name.trim() || !editing.category.trim()) return;
    setSaving(true);
    try {
      const id = isNew ? sanitizeId(editing.id || editing.slug || editing.name) : editing.id;
      await saveApp(
        {
          id,
          slug: slugifyLatin(editing.slug || editing.name),
          name: editing.name,
          category: editing.category,
          description: editing.description,
          iconUrl: editing.iconUrl,
          officialUrl: editing.officialUrl,
          platform: editing.platform,
          status: editing.status,
          sortOrder: Number(editing.sortOrder) || 0,
        },
        isNew,
      );
      setEditing(null);
      await onChanged();
      onNotify('تم حفظ التطبيق بنجاح.');
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'تعذر حفظ التطبيق.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (a: AppEntry) => {
    if (!window.confirm(`حذف التطبيق "${a.name}"؟`)) return;
    try {
      await deleteApp(a.id);
      await onChanged();
      onNotify('تم حذف التطبيق.');
    } catch {
      onNotify('تعذر حذف التطبيق.');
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
          إضافة تطبيق
        </button>
      </div>

      {editing ? (
        <form onSubmit={handleSave} className="card-flat p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-[#E2E8F0]">
            <h3 className="text-lg font-bold text-[#1E293B]">
              {isNew ? 'إضافة تطبيق جديد' : `تعديل: ${editing.name}`}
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
              <span className="text-xs font-bold text-[#5B6B7F]">اسم التطبيق *</span>
              <input
                type="text"
                required
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className="input-flat w-full px-3.5 py-2 text-sm"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-bold text-[#5B6B7F]">التصنيف *</span>
              <input
                type="text"
                required
                value={editing.category}
                onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                placeholder="إنتاجية / تصوير / أدوات"
                className="input-flat w-full px-3.5 py-2 text-sm"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-bold text-[#5B6B7F]">المنصة</span>
              <select
                value={editing.platform}
                onChange={(e) =>
                  setEditing({ ...editing, platform: e.target.value as AppPlatform })
                }
                className="input-flat w-full px-3.5 py-2 text-sm"
              >
                <option value="Both">Android وiOS</option>
                <option value="Android">Android فقط</option>
                <option value="iOS">iOS فقط</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-xs font-bold text-[#5B6B7F]">رابط الأيقونة (https://)</span>
              <input
                type="url"
                dir="ltr"
                value={editing.iconUrl}
                onChange={(e) => setEditing({ ...editing, iconUrl: e.target.value })}
                className="input-flat w-full px-3.5 py-2 text-sm font-latin"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-bold text-[#5B6B7F]">الرابط الرسمي (https://)</span>
              <input
                type="url"
                dir="ltr"
                value={editing.officialUrl}
                onChange={(e) => setEditing({ ...editing, officialUrl: e.target.value })}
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
          </div>

          <label className="space-y-1 block">
            <span className="text-xs font-bold text-[#5B6B7F]">الوصف</span>
            <textarea
              rows={3}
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
            {saving ? 'جارٍ الحفظ...' : 'حفظ التطبيق'}
          </button>
        </form>
      ) : null}

      <div className="space-y-2.5">
        {apps.map((a) => (
          <div
            key={a.id}
            className="card-flat p-4 flex items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <h4 className="font-bold text-[#1E293B] truncate">{a.name}</h4>
              <p className="text-xs text-[#5B6B7F]">
                {a.category} · {a.platform === 'Both' ? 'Android وiOS' : a.platform} ·{' '}
                <span className={a.status === 'published' ? 'text-[#0B3B60] font-bold' : ''}>
                  {a.status === 'published' ? 'منشور' : 'مسودة'}
                </span>
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => openEdit(a)}
                aria-label={`تعديل ${a.name}`}
                className="btn-outline w-9 h-9 cursor-pointer"
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleDelete(a)}
                aria-label={`حذف ${a.name}`}
                className="btn-outline w-9 h-9 text-[#B42318] cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
        {apps.length === 0 ? (
          <div className="surface-muted p-8 text-center text-sm text-[#5B6B7F]">
            لا توجد تطبيقات مضافة بعد.
          </div>
        ) : null}
      </div>
    </div>
  );
}
