import { Link, useParams } from 'react-router-dom';
import { SeoHead } from '../components/SeoHead';
import { SmartImage } from '../components/SmartImage';
import { useCatalog } from '../context/CatalogContext';
import { FALLBACK_ARTICLE_IMAGE } from '../lib/constants';
import { formatArabicDate } from '../lib/format';

export function ArticleDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { articles, getPhoneById, loading } = useCatalog();

  const article = articles.find((a) => a.slug === slug);
  const relatedPhone = article?.relatedPhoneId ? getPhoneById(article.relatedPhoneId) : undefined;

  if (loading) {
    return (
      <div className="sudnoya-container py-10">
        <div className="card-flat p-8 h-80" />
      </div>
    );
  }

  if (!article) {
    return (
      <>
        <SeoHead title="المقال غير موجود" description="المحتوى المطلوب غير متوفر." noIndex />
        <div className="sudnoya-container py-14">
          <div className="card-flat p-8 text-center max-w-lg mx-auto">
            <h1 className="text-2xl font-bold text-[#0B3B60] mb-2">المحتوى غير متوفر</h1>
            <p className="text-sm text-[#5B6B7F] mb-5">قد يكون المقال قيد المراجعة أو الرابط غير صحيح.</p>
            <Link to="/articles" className="btn-primary px-6 py-2.5 text-sm font-bold">
              العودة إلى المقالات
            </Link>
          </div>
        </div>
      </>
    );
  }

  const isReview = article.type === 'review';
  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.title,
    description: article.excerpt,
    image: article.coverImageUrl || `${window.location.origin}${FALLBACK_ARTICLE_IMAGE}`,
    author: article.authorName
      ? { '@type': 'Person', name: article.authorName }
      : { '@type': 'Organization', name: 'سدنويا' },
    publisher: { '@type': 'Organization', name: 'سدنويا — Sudnoya' },
    inLanguage: 'ar',
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'الرئيسية', item: `${window.location.origin}/` },
      {
        '@type': 'ListItem',
        position: 2,
        name: isReview ? 'المراجعات' : 'المقالات',
        item: `${window.location.origin}${isReview ? '/reviews' : '/articles'}`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: article.title,
        item: `${window.location.origin}/articles/${article.slug}`,
      },
    ],
  };

  const paragraphs = article.content.split(/\n{2,}/).filter(Boolean);

  return (
    <>
      <SeoHead
        title={article.title}
        description={article.excerpt}
        image={article.coverImageUrl || FALLBACK_ARTICLE_IMAGE}
        type="article"
        jsonLd={[articleSchema, breadcrumbSchema]}
      />

      <div className="sudnoya-container py-8">
        <article className="card-flat p-5 sm:p-8 max-w-4xl mx-auto space-y-5">
          <nav aria-label="مسار التنقل" className="text-xs text-[#5B6B7F] flex flex-wrap items-center gap-2">
            <Link to="/" className="hover:text-[#0B3B60]">الرئيسية</Link>
            <span aria-hidden="true">/</span>
            <Link to={isReview ? '/reviews' : '/articles'} className="hover:text-[#0B3B60]">
              {isReview ? 'المراجعات' : 'المقالات'}
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-[#1E293B] font-medium line-clamp-1">{article.title}</span>
          </nav>

          <header className="space-y-2.5">
            <div className="text-xs text-[#5B6B7F] flex flex-wrap items-center gap-2">
              <span className="font-bold text-[#0B3B60]">{isReview ? 'مراجعة منتج' : 'مقال'}</span>
              {article.authorName ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{article.authorName}</span>
                </>
              ) : null}
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {formatArabicDate(article.updatedAt || article.createdAt)}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#1E293B] leading-snug">
              {article.title}
            </h1>
            {article.excerpt ? (
              <p className="text-sm sm:text-base text-[#5B6B7F] leading-relaxed">{article.excerpt}</p>
            ) : null}
          </header>

          <div className="border border-[#E2E8F0] bg-[#F4F6F9] rounded-md overflow-hidden aspect-[16/9]">
            <SmartImage
              src={article.coverImageUrl || FALLBACK_ARTICLE_IMAGE}
              alt={article.coverImageAlt || article.title}
              fallbackSrc={FALLBACK_ARTICLE_IMAGE}
              className="w-full h-full"
              loading="eager"
            />
          </div>

          <div className="space-y-4 text-base text-[#1E293B] leading-[1.9] max-w-[72ch]">
            {paragraphs.map((p, idx) => (
              <p key={idx} className="whitespace-pre-line">
                {p}
              </p>
            ))}
          </div>

          {relatedPhone ? (
            <div className="surface-muted p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs text-[#5B6B7F]">الهاتف المرتبط</p>
                <p className="text-base font-bold text-[#1E293B] font-latin">{relatedPhone.name}</p>
              </div>
              <Link
                to={`/phones/${relatedPhone.slug}`}
                className="btn-primary px-5 py-2 text-sm font-bold whitespace-nowrap self-start sm:self-auto"
              >
                عرض مواصفات الهاتف
              </Link>
            </div>
          ) : null}
        </article>
      </div>
    </>
  );
}
