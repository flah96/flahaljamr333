import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';
import { SeoHead } from '../components/SeoHead';
import { SmartImage } from '../components/SmartImage';
import { useCatalog } from '../context/CatalogContext';
import { FALLBACK_APP_IMAGE, safeExternalHref } from '../lib/constants';

export function AppsPage() {
  const { apps, loading } = useCatalog();
  const [selectedCategory, setSelectedCategory] = useState('');

  const categories = useMemo(
    () => Array.from(new Set(apps.map((a) => a.category).filter(Boolean))),
    [apps],
  );

  const visibleApps = useMemo(
    () => (selectedCategory ? apps.filter((a) => a.category === selectedCategory) : apps),
    [apps, selectedCategory],
  );

  return (
    <>
      <SeoHead
        title="أفضل التطبيقات للهواتف الذكية"
        description="مجموعة منتقاة من التطبيقات المفيدة والسريعة للعمل اليومي والتصوير وتوفير البيانات على الهواتف الذكية."
      />

      <div className="bg-[#F4F6F9] border-b border-[#E2E8F0] py-8">
        <div className="sudnoya-container">
          <nav aria-label="مسار التنقل" className="text-xs text-[#5B6B7F] mb-2 flex items-center gap-2">
            <Link to="/" className="hover:text-[#0B3B60]">الرئيسية</Link>
            <span aria-hidden="true">/</span>
            <span className="text-[#1E293B] font-medium">أفضل التطبيقات</span>
          </nav>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1E293B] mb-2">
            أفضل <span className="heading-highlight-navy">التطبيقات</span>
          </h1>
          <p className="text-sm text-[#5B6B7F] max-w-2xl leading-relaxed">
            ترشيحات لتطبيقات عملية وموثوقة بروابطها الرسمية فقط.
          </p>

          {categories.length > 0 ? (
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedCategory('')}
                aria-pressed={!selectedCategory}
                className={`px-4 py-1.5 text-xs font-bold cursor-pointer ${
                  !selectedCategory ? 'btn-primary' : 'btn-outline'
                }`}
              >
                الكل
              </button>
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat === selectedCategory ? '' : cat)}
                  aria-pressed={cat === selectedCategory}
                  className={`px-4 py-1.5 text-xs font-bold cursor-pointer ${
                    cat === selectedCategory ? 'btn-primary' : 'btn-outline'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      <div className="sudnoya-container py-8">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((n) => (
              <div key={n} className="card-flat p-5 h-44" />
            ))}
          </div>
        ) : visibleApps.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {visibleApps.map((app) => {
              const safeUrl = safeExternalHref(app.officialUrl);
              return (
                <article
                  key={app.id}
                  className="card-flat-hover p-5 flex flex-col gap-3.5"
                >
                  <div className="flex items-center gap-3">
                    <div className="border border-[#E2E8F0] bg-[#F4F6F9] w-12 h-12 rounded overflow-hidden shrink-0">
                      <SmartImage
                        src={app.iconUrl || FALLBACK_APP_IMAGE}
                        alt={`أيقونة ${app.name}`}
                        fallbackSrc={FALLBACK_APP_IMAGE}
                        className="w-full h-full"
                      />
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-base font-bold text-[#1E293B] truncate">{app.name}</h2>
                      <p className="text-xs text-[#5B6B7F]">
                        {app.category}
                        <span aria-hidden="true" className="mx-1.5">·</span>
                        <span>{app.platform === 'Both' ? 'Android وiOS' : app.platform}</span>
                      </p>
                    </div>
                  </div>
                  <p className="text-sm text-[#334155] leading-relaxed flex-1">
                    {app.description}
                  </p>
                  {safeUrl ? (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-outline px-4 py-2 text-xs font-bold gap-1.5 self-start"
                    >
                      <span>الموقع الرسمي</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  ) : null}
                </article>
              );
            })}
          </div>
        ) : (
          <div className="surface-muted p-8 text-center">
            <p className="text-base font-bold text-[#0B3B60] mb-1.5">لا توجد تطبيقات منشورة بعد</p>
            <p className="text-sm text-[#5B6B7F]">
              تُضاف التطبيقات وتُعتمد من لوحة الإدارة لتظهر هنا.
            </p>
          </div>
        )}
      </div>
    </>
  );
}
