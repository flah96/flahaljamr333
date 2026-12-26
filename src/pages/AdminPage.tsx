import { useCallback, useEffect, useState } from 'react';
import { Database, LogOut, ShieldCheck } from 'lucide-react';
import { SeoHead } from '../components/SeoHead';
import { useAuth } from '../context/AuthContext';
import { useCatalog } from '../context/CatalogContext';
import { ADMIN_EMAIL } from '../lib/firebase';
import {
  defaultSettings,
  fetchAllAppsAdmin,
  fetchAllArticlesAdmin,
  fetchAllPhonesAdmin,
  fetchBrands,
  fetchPublicSettings,
  seedInitialCatalog,
} from '../lib/firestoreService';
import type { AppEntry, Article, Brand, Phone, SiteSettings } from '../types';
import { AdminAppsTab } from './admin/AdminAppsTab';
import { AdminArticlesTab } from './admin/AdminArticlesTab';
import { AdminBrandsTab } from './admin/AdminBrandsTab';
import { AdminPhonesTab } from './admin/AdminPhonesTab';
import { AdminPricingTab } from './admin/AdminPricingTab';
import { AdminSettingsTab } from './admin/AdminSettingsTab';

type AdminTab = 'phones' | 'pricing' | 'brands' | 'articles' | 'apps' | 'settings';

const TABS: { id: AdminTab; label: string }[] = [
  { id: 'phones', label: 'الهواتف' },
  { id: 'pricing', label: 'الأسعار والصرف' },
  { id: 'brands', label: 'الشركات' },
  { id: 'articles', label: 'المقالات والمراجعات' },
  { id: 'apps', label: 'التطبيقات' },
  { id: 'settings', label: 'الإعدادات' },
];

export function AdminPage() {
  const { user, authReady, isAdmin, authError, signInAdmin, signOutAdmin } = useAuth();
  const { refreshPublicCatalog } = useCatalog();

  const [tab, setTab] = useState<AdminTab>('phones');
  const [settings, setSettings] = useState<SiteSettings>(defaultSettings());
  const [brands, setBrands] = useState<Brand[]>([]);
  const [phones, setPhones] = useState<Phone[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [apps, setApps] = useState<AppEntry[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [notice, setNotice] = useState('');

  const notify = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice((curr) => (curr === msg ? '' : curr)), 5000);
  };

  const loadAdminData = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingData(true);
    try {
      const [s, b, p, a, ap] = await Promise.all([
        fetchPublicSettings(),
        fetchBrands(),
        fetchAllPhonesAdmin(),
        fetchAllArticlesAdmin(),
        fetchAllAppsAdmin(),
      ]);
      setSettings(s);
      setBrands(b);
      setPhones(
        p.sort((x, y) => {
          const orderDiff = x.featuredOrder - y.featuredOrder;
          if (orderDiff !== 0) return orderDiff;
          return x.name.localeCompare(y.name);
        }),
      );
      setArticles(a);
      setApps(ap);
      await refreshPublicCatalog();
    } catch (error) {
      notify(error instanceof Error ? error.message : 'تعذر تحميل بيانات الإدارة.');
    } finally {
      setLoadingData(false);
    }
  }, [isAdmin, refreshPublicCatalog]);

  useEffect(() => {
    if (authReady && isAdmin) {
      void loadAdminData();
    }
  }, [authReady, isAdmin, loadAdminData]);

  const handleSeed = async () => {
    setSeeding(true);
    try {
      const res = await seedInitialCatalog();
      await loadAdminData();
      notify(
        `تم تجهيز القائمة الأولية: ${res.brandsAdded} شركة جديدة و${res.phonesAdded} هاتف مسودة (دون أي مواصفات أو أسعار مخترعة).`,
      );
    } catch (error) {
      notify(error instanceof Error ? error.message : 'تعذر تجهيز القائمة الأولية.');
    } finally {
      setSeeding(false);
    }
  };

  return (
    <>
      <SeoHead
        title="لوحة الإدارة — سدنويا"
        description="لوحة إدارة محتوى سدنويا."
        noIndex
      />

      <div className="sudnoya-container py-8 space-y-6">
        {!authReady ? (
          <div className="card-flat p-8 text-center text-[#5B6B7F]">
            جارٍ التحقق من الجلسة...
          </div>
        ) : !isAdmin ? (
          <div className="card-flat p-8 sm:p-10 max-w-lg mx-auto text-center space-y-4">
            <div className="w-14 h-14 rounded-md bg-[#E8F1F8] mx-auto flex items-center justify-center text-[#0B3B60]">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <h1 className="text-2xl font-bold text-[#1E293B]">إدارة سدنويا</h1>
            <p className="text-sm text-[#5B6B7F] leading-relaxed">
              الدخول متاح حصرياً عبر حساب Google المصرّح به (
              <span className="font-latin text-[#0B3B60] font-bold" dir="ltr">
                {ADMIN_EMAIL}
              </span>
              ) والمحمي بقواعد أمان Firestore.
            </p>
            {authError ? (
              <p role="alert" className="bg-[#FEF3F2] border border-[#FECDCA] rounded px-4 py-2.5 text-sm text-[#B42318] font-medium">
                {authError}
              </p>
            ) : null}
            <button
              type="button"
              onClick={() => void signInAdmin()}
              className="btn-primary px-7 py-2.5 text-sm font-bold cursor-pointer"
            >
              تسجيل الدخول بحساب Google
            </button>
          </div>
        ) : (
          <>
            {/* Admin Header */}
            <header className="card-flat p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-[#1E293B]">
                  لوحة إدارة سدنويا
                </h1>
                <p className="text-xs sm:text-sm text-[#5B6B7F] mt-1 font-latin" dir="ltr">
                  {user?.email}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {phones.length < 20 || brands.length < 7 ? (
                  <button
                    type="button"
                    onClick={() => void handleSeed()}
                    disabled={seeding}
                    className="btn-amber px-4 py-2 text-sm font-bold gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <Database className="w-4 h-4" />
                    <span>
                      {seeding
                        ? 'جارٍ التجهيز...'
                        : 'تجهيز 7 شركات و20 مسودة هاتف'}
                    </span>
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => void signOutAdmin()}
                  className="btn-outline px-4 py-2 text-sm font-bold gap-2 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  خروج
                </button>
              </div>
            </header>

            {notice ? (
              <div
                role="status"
                aria-live="polite"
                className="bg-[#E8F1F8] border border-[#0B3B60]/20 rounded px-4 py-3 text-sm font-bold text-[#0B3B60]"
              >
                {notice}
              </div>
            ) : null}

            {/* Summary KPIs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="surface-muted p-4">
                <p className="text-xs text-[#5B6B7F]">الهواتف المنشورة</p>
                <p className="text-2xl font-bold text-[#0B3B60] tabular-nums mt-1">
                  {phones.filter((p) => p.status === 'published').length}
                </p>
              </div>
              <div className="surface-muted p-4">
                <p className="text-xs text-[#5B6B7F]">المسودات</p>
                <p className="text-2xl font-bold text-[#1E293B] tabular-nums mt-1">
                  {phones.filter((p) => p.status === 'draft').length}
                </p>
              </div>
              <div className="surface-muted p-4">
                <p className="text-xs text-[#5B6B7F]">الشركات</p>
                <p className="text-2xl font-bold text-[#1E293B] tabular-nums mt-1">
                  {brands.length}
                </p>
              </div>
              <div className="surface-muted p-4">
                <p className="text-xs text-[#5B6B7F]">المقالات والمراجعات</p>
                <p className="text-2xl font-bold text-[#1E293B] tabular-nums mt-1">
                  {articles.length}
                </p>
              </div>
            </div>

            {/* Tabs */}
            <nav aria-label="أقسام الإدارة" className="flex flex-wrap gap-2 border-b border-[#E2E8F0] pb-3">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  aria-pressed={tab === t.id}
                  className={`px-4 py-2 text-sm font-bold cursor-pointer whitespace-nowrap ${
                    tab === t.id ? 'btn-primary' : 'btn-outline'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </nav>

            {loadingData ? (
              <div className="card-flat p-8 text-center text-sm text-[#5B6B7F]">
                جارٍ تحميل بيانات لوحة الإدارة...
              </div>
            ) : tab === 'phones' ? (
              <AdminPhonesTab
                phones={phones}
                brands={brands}
                exchangeRate={settings.exchangeRate}
                onChanged={loadAdminData}
                onNotify={notify}
              />
            ) : tab === 'pricing' ? (
              <AdminPricingTab
                phones={phones}
                settings={settings}
                onChanged={loadAdminData}
                onNotify={notify}
              />
            ) : tab === 'brands' ? (
              <AdminBrandsTab brands={brands} onChanged={loadAdminData} onNotify={notify} />
            ) : tab === 'articles' ? (
              <AdminArticlesTab
                articles={articles}
                phones={phones}
                onChanged={loadAdminData}
                onNotify={notify}
              />
            ) : tab === 'apps' ? (
              <AdminAppsTab apps={apps} onChanged={loadAdminData} onNotify={notify} />
            ) : (
              <AdminSettingsTab settings={settings} onChanged={loadAdminData} onNotify={notify} />
            )}
          </>
        )}
      </div>
    </>
  );
}
