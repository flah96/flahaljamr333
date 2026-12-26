import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  defaultSettings,
  fetchBrands,
  fetchPublicSettings,
  fetchPublishedApps,
  fetchPublishedArticles,
  fetchPublishedPhones,
} from '../lib/firestoreService';
import type { AppEntry, Article, Brand, Phone, SiteSettings } from '../types';

interface CatalogContextValue {
  settings: SiteSettings;
  brands: Brand[];
  phones: Phone[];
  articles: Article[];
  apps: AppEntry[];
  loading: boolean;
  error: string | null;
  refreshPublicCatalog: () => Promise<void>;
  getBrandById: (brandId: string) => Brand | undefined;
  getPhoneBySlug: (slug: string) => Phone | undefined;
  getPhoneById: (id: string) => Phone | undefined;
}

const CatalogContext = createContext<CatalogContextValue | null>(null);

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<SiteSettings>(defaultSettings());
  const [brands, setBrands] = useState<Brand[]>([]);
  const [phones, setPhones] = useState<Phone[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [apps, setApps] = useState<AppEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshPublicCatalog = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [s, b, p, a, ap] = await Promise.all([
        fetchPublicSettings().catch(() => defaultSettings()),
        fetchBrands().catch(() => [] as Brand[]),
        fetchPublishedPhones().catch(() => [] as Phone[]),
        fetchPublishedArticles().catch(() => [] as Article[]),
        fetchPublishedApps().catch(() => [] as AppEntry[]),
      ]);
      setSettings(s);
      setBrands(b);
      setPhones(
        p.sort((x, y) => {
          const tx = x.updatedAt?.toMillis?.() ?? 0;
          const ty = y.updatedAt?.toMillis?.() ?? 0;
          return ty - tx;
        }),
      );
      setArticles(
        a.sort((x, y) => {
          const tx = x.updatedAt?.toMillis?.() ?? 0;
          const ty = y.updatedAt?.toMillis?.() ?? 0;
          return ty - tx;
        }),
      );
      setApps(ap);
    } catch {
      setError('تعذر تحميل البيانات حالياً. تحقق من اتصال الإنترنت وحاول مجدداً.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshPublicCatalog();
  }, [refreshPublicCatalog]);

  const brandMap = useMemo(() => new Map(brands.map((b) => [b.id, b])), [brands]);
  const phoneSlugMap = useMemo(() => new Map(phones.map((p) => [p.slug, p])), [phones]);
  const phoneIdMap = useMemo(() => new Map(phones.map((p) => [p.id, p])), [phones]);

  const value = useMemo<CatalogContextValue>(
    () => ({
      settings,
      brands,
      phones,
      articles,
      apps,
      loading,
      error,
      refreshPublicCatalog,
      getBrandById: (id) => brandMap.get(id),
      getPhoneBySlug: (slug) => phoneSlugMap.get(slug),
      getPhoneById: (id) => phoneIdMap.get(id),
    }),
    [settings, brands, phones, articles, apps, loading, error, refreshPublicCatalog, brandMap, phoneSlugMap, phoneIdMap],
  );

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog(): CatalogContextValue {
  const ctx = useContext(CatalogContext);
  if (!ctx) throw new Error('useCatalog must be used inside CatalogProvider');
  return ctx;
}
