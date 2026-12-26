import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { SeoHead } from '../components/SeoHead';
import { SmartImage } from '../components/SmartImage';
import { useCatalog } from '../context/CatalogContext';
import { FALLBACK_ARTICLE_IMAGE } from '../lib/constants';
import { formatArabicDate } from '../lib/format';
import type { ArticleType } from '../types';

export function ArticlesPage({ mode }: { mode: ArticleType }) {
  const { articles, loading } = useCatalog();
  const isReview = mode === 'review';

  const filtered = useMemo(
    () => articles.filter((a) => a.type === mode),
    [articles, mode],
  );

  const pageTitle = isReview ? 'مراجعات المنتجات' : 'المقالات والأدلة';
  const pageDesc = isReview
    ? 'مراجعات متوازنة وموضوعية للهواتف الذكية توضح الأداء اليومي والكاميرا والبطارية والمميزات والعيوب.'
    : 'مقالات وأدلة إرشادية مبسطة تساعدك على فهم مواصفات الهواتف واختيار الجهاز المناسب في السودان.';

  return (
    <>
      <SeoHead title={pageTitle} description={pageDesc} />

      <div className="bg-[#F4F6F9] border-b border-[#E2E8F0] py-8">
        <div className="sudnoya-container">
          <nav aria-label="مسار التنقل" className="text-xs text-[#5B6B7F] mb-2 flex items-center gap-2">
            <Link to="/" className="hover:text-[#0B3B60]">الرئيسية</Link>
            <span aria-hidden="true">/</span>
            <span className="text-[#1E293B] font-medium">{pageTitle}</span>
          </nav>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1E293B] mb-2">
            {isReview ? (
              <>
                مراجعات <span className="heading-highlight-navy">المنتجات</span>
              </>
            ) : (
              <>
                المقالات <span className="heading-highlight-amber">والأدلة</span>
              </>
            )}
          </h1>
          <p className="text-sm text-[#5B6B7F] max-w-2xl leading-relaxed">{pageDesc}</p>
        </div>
      </div>

      <div className="sudnoya-container py-8">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((n) => (
              <div key={n} className="card-flat p-4 h-64" />
            ))}
          </div>
        ) : filtered.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((item) => (
              <article
                key={item.id}
                className="card-flat-hover p-4 flex flex-col gap-3"
              >
                <Link
                  to={`/articles/${item.slug}`}
                  className="block border border-[#E2E8F0] bg-[#F4F6F9] rounded overflow-hidden aspect-[4/3]"
                >
                  <SmartImage
                    src={item.coverImageUrl || FALLBACK_ARTICLE_IMAGE}
                    alt={item.coverImageAlt || item.title}
                    fallbackSrc={FALLBACK_ARTICLE_IMAGE}
                    className="w-full h-full"
                  />
                </Link>

                <div className="flex flex-col gap-1.5 flex-1">
                  <div className="text-xs text-[#5B6B7F] flex items-center gap-2">
                    <span className="font-bold text-[#0B3B60]">
                      {item.type === 'review' ? 'مراجعة' : 'مقال'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {formatArabicDate(item.updatedAt || item.createdAt)}
                    </span>
                  </div>
                  <Link to={`/articles/${item.slug}`}>
                    <h2 className="text-base font-bold text-[#1E293B] hover:text-[#0B3B60] leading-snug">
                      {item.title}
                    </h2>
                  </Link>
                  <p className="text-sm text-[#5B6B7F] line-clamp-3 leading-relaxed">
                    {item.excerpt}
                  </p>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="surface-muted p-8 text-center">
            <p className="text-base font-bold text-[#0B3B60] mb-1.5">
              {isReview ? 'لا توجد مراجعات منشورة بعد' : 'لا توجد مقالات منشورة بعد'}
            </p>
            <p className="text-sm text-[#5B6B7F]">
              تُضاف وتُعتمد المقالات والمراجعات مباشرة من لوحة الإدارة.
            </p>
          </div>
        )}
      </div>
    </>
  );
}
