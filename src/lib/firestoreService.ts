import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import {
  DEFAULT_CONTACT_EMAIL,
  EMPTY_SPECS,
  isValidSafeHttpsUrl,
} from './constants';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { computePhoneSdgPrice, sanitizeId, slugifyLatin } from './format';
import { INITIAL_BRANDS, INITIAL_DRAFT_PHONES } from './initialCatalog';
import type {
  AppEntry,
  Article,
  Brand,
  Phone,
  PhoneSpecs,
  PriceHistoryEntry,
  SiteSettings,
} from '../types';

function cleanSpecs(specs: Partial<PhoneSpecs> | undefined): PhoneSpecs {
  const result: PhoneSpecs = { ...EMPTY_SPECS };
  (Object.keys(EMPTY_SPECS) as (keyof PhoneSpecs)[]).forEach((key) => {
    const val = specs?.[key];
    const maxLen = key === 'weight' ? 120 : key === 'ram' || key === 'storage' || key === 'os' || key === 'network' || key === 'dimensions' || key === 'protection' || key === 'audio' ? 160 : key === 'battery' || key === 'charging' ? 200 : 240;
    result[key] = typeof val === 'string' ? val.trim().slice(0, maxLen) : '';
  });
  return result;
}

function cleanUrlList(urls: string[], maxItems: number): string[] {
  return urls
    .map((u) => u.trim().slice(0, 500))
    .filter((u) => u.length > 0 && isValidSafeHttpsUrl(u) && u.startsWith('https://'))
    .slice(0, maxItems);
}

export function defaultSettings(): SiteSettings {
  return {
    exchangeRate: null,
    exchangeRateUpdatedAt: null,
    contactEmail: DEFAULT_CONTACT_EMAIL,
    gaMeasurementId: '',
    searchConsoleCode: '',
    updatedAt: null,
    updatedBy: '',
  };
}

export async function fetchPublicSettings(): Promise<SiteSettings> {
  const path = 'settings/public';
  try {
    const snap = await getDoc(doc(db, 'settings', 'public'));
    if (!snap.exists()) return defaultSettings();
    const d = snap.data();
    return {
      exchangeRate: typeof d.exchangeRate === 'number' ? d.exchangeRate : null,
      exchangeRateUpdatedAt: (d.exchangeRateUpdatedAt as Timestamp) ?? null,
      contactEmail: typeof d.contactEmail === 'string' ? d.contactEmail : DEFAULT_CONTACT_EMAIL,
      gaMeasurementId: typeof d.gaMeasurementId === 'string' ? d.gaMeasurementId : '',
      searchConsoleCode: typeof d.searchConsoleCode === 'string' ? d.searchConsoleCode : '',
      updatedAt: (d.updatedAt as Timestamp) ?? null,
      updatedBy: typeof d.updatedBy === 'string' ? d.updatedBy : '',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveSettings(input: {
  exchangeRate: number | null;
  contactEmail: string;
  gaMeasurementId: string;
  searchConsoleCode: string;
  rateChanged?: boolean;
}): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('يجب تسجيل الدخول بحساب الإدارة أولاً.');
  const path = 'settings/public';
  try {
    const ref = doc(db, 'settings', 'public');
    const existingSnap = await getDoc(ref);
    const payload: Record<string, unknown> = {
      exchangeRate:
        input.exchangeRate !== null && Number.isFinite(input.exchangeRate) && input.exchangeRate >= 0
          ? input.exchangeRate
          : null,
      exchangeRateUpdatedAt: input.rateChanged
        ? serverTimestamp()
        : existingSnap.exists()
          ? existingSnap.data().exchangeRateUpdatedAt ?? null
          : null,
      contactEmail: input.contactEmail.trim().slice(0, 160) || DEFAULT_CONTACT_EMAIL,
      gaMeasurementId: input.gaMeasurementId.trim().slice(0, 40),
      searchConsoleCode: input.searchConsoleCode.trim().slice(0, 120),
      updatedAt: serverTimestamp(),
      updatedBy: uid.slice(0, 128),
    };
    if (existingSnap.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchBrands(): Promise<Brand[]> {
  const path = 'brands';
  try {
    const q = query(collection(db, path), orderBy('sortOrder', 'asc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        name: String(d.name ?? ''),
        nameAr: String(d.nameAr ?? ''),
        slug: String(d.slug ?? docSnap.id),
        logoUrl: String(d.logoUrl ?? ''),
        parentCompanyName: String(d.parentCompanyName ?? ''),
        parentLogoUrl: String(d.parentLogoUrl ?? ''),
        description: String(d.description ?? ''),
        sortOrder: Number(d.sortOrder ?? 0),
        createdAt: (d.createdAt as Timestamp) ?? null,
        updatedAt: (d.updatedAt as Timestamp) ?? null,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveBrand(
  input: Omit<Brand, 'createdAt' | 'updatedAt'>,
  isNew: boolean,
): Promise<void> {
  const id = sanitizeId(input.id || input.slug || input.name);
  const path = `brands/${id}`;
  if (!isValidSafeHttpsUrl(input.logoUrl) || !isValidSafeHttpsUrl(input.parentLogoUrl)) {
    throw new Error('روابط الشعارات يجب أن تبدأ بـ https:// فقط.');
  }
  try {
    const ref = doc(db, 'brands', id);
    const common = {
      name: input.name.trim().slice(0, 80),
      nameAr: input.nameAr.trim().slice(0, 80) || input.name.trim().slice(0, 80),
      slug: slugifyLatin(input.slug || input.name).slice(0, 80),
      logoUrl: input.logoUrl.trim().slice(0, 500),
      parentCompanyName: input.parentCompanyName.trim().slice(0, 100),
      parentLogoUrl: input.parentLogoUrl.trim().slice(0, 500),
      description: input.description.trim().slice(0, 600),
      sortOrder: Math.max(0, Math.min(1000, Number(input.sortOrder) || 0)),
      updatedAt: serverTimestamp(),
    };
    if (isNew) {
      await setDoc(ref, {
        id,
        ...common,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, common);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteBrand(brandId: string): Promise<void> {
  const path = `brands/${brandId}`;
  try {
    await deleteDoc(doc(db, 'brands', brandId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function mapPhone(id: string, d: Record<string, unknown>): Phone {
  return {
    id,
    slug: String(d.slug ?? id),
    brandId: String(d.brandId ?? ''),
    name: String(d.name ?? ''),
    modelCode: String(d.modelCode ?? ''),
    status: d.status === 'published' ? 'published' : 'draft',
    isFeatured: Boolean(d.isFeatured),
    featuredOrder: Number(d.featuredOrder ?? 0),
    usageTags: Array.isArray(d.usageTags)
      ? (d.usageTags.filter((t) =>
          ['camera', 'gaming', 'battery', 'daily'].includes(String(t)),
        ) as Phone['usageTags'])
      : [],
    releaseYear: typeof d.releaseYear === 'number' ? d.releaseYear : null,
    images: Array.isArray(d.images) ? d.images.map(String) : [],
    imageAlt: String(d.imageAlt ?? ''),
    usdPrice: typeof d.usdPrice === 'number' ? d.usdPrice : null,
    manualSdgPrice: typeof d.manualSdgPrice === 'number' ? d.manualSdgPrice : null,
    priceSource:
      d.priceSource === 'auto' || d.priceSource === 'manual' ? d.priceSource : 'none',
    summary: String(d.summary ?? ''),
    specs: cleanSpecs(d.specs as Partial<PhoneSpecs> | undefined),
    pros: Array.isArray(d.pros) ? d.pros.map(String) : [],
    cons: Array.isArray(d.cons) ? d.cons.map(String) : [],
    alternativePhoneIds: Array.isArray(d.alternativePhoneIds)
      ? d.alternativePhoneIds.map(String)
      : [],
    createdAt: (d.createdAt as Timestamp) ?? null,
    updatedAt: (d.updatedAt as Timestamp) ?? null,
    priceUpdatedAt: (d.priceUpdatedAt as Timestamp) ?? null,
  };
}

export async function fetchPublishedPhones(): Promise<Phone[]> {
  const path = 'phones';
  try {
    const q = query(
      collection(db, path),
      where('status', '==', 'published'),
      limit(100),
    );
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => mapPhone(docSnap.id, docSnap.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllPhonesAdmin(): Promise<Phone[]> {
  const path = 'phones';
  try {
    const q = query(collection(db, path), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => mapPhone(docSnap.id, docSnap.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function savePhone(
  input: Omit<Phone, 'createdAt' | 'updatedAt' | 'priceUpdatedAt'>,
  isNew: boolean,
  options?: { recordPriceHistory?: boolean; exchangeRate?: number | null; note?: string },
): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('يجب تسجيل الدخول بحساب الإدارة أولاً.');
  const id = sanitizeId(input.id || input.slug || input.name);
  const path = `phones/${id}`;

  const safeImages = cleanUrlList(input.images, 6);
  const safeTags = input.usageTags
    .filter((t) => ['camera', 'gaming', 'battery', 'daily'].includes(t))
    .slice(0, 5);
  const safePros = input.pros.map((s) => s.trim().slice(0, 200)).filter(Boolean).slice(0, 10);
  const safeCons = input.cons.map((s) => s.trim().slice(0, 200)).filter(Boolean).slice(0, 10);
  const safeAlts = input.alternativePhoneIds
    .map((s) => sanitizeId(s))
    .filter((s) => s && s !== id)
    .slice(0, 6);

  const normalizedUsd =
    input.usdPrice !== null && Number.isFinite(input.usdPrice) && input.usdPrice >= 0
      ? Number(input.usdPrice)
      : null;
  const normalizedManual =
    input.manualSdgPrice !== null &&
    Number.isFinite(input.manualSdgPrice) &&
    input.manualSdgPrice >= 0
      ? Number(input.manualSdgPrice)
      : null;
  const effectiveSource =
    input.priceSource === 'manual' && normalizedManual !== null && normalizedManual > 0
      ? 'manual'
      : input.priceSource === 'auto' && normalizedUsd !== null && normalizedUsd > 0
        ? 'auto'
        : 'none';

  const common = {
    slug: slugifyLatin(input.slug || input.name).slice(0, 120),
    brandId: sanitizeId(input.brandId),
    name: input.name.trim().slice(0, 140),
    modelCode: input.modelCode.trim().slice(0, 80),
    status: input.status === 'published' ? 'published' : 'draft',
    isFeatured: Boolean(input.isFeatured),
    featuredOrder: Math.max(0, Math.min(10000, Number(input.featuredOrder) || 0)),
    usageTags: safeTags,
    releaseYear:
      input.releaseYear !== null &&
      input.releaseYear >= 2015 &&
      input.releaseYear <= 2040
        ? Math.round(input.releaseYear)
        : null,
    images: safeImages,
    imageAlt: input.imageAlt.trim().slice(0, 200),
    usdPrice: normalizedUsd,
    manualSdgPrice: normalizedManual,
    priceSource: effectiveSource,
    summary: input.summary.trim().slice(0, 1200),
    specs: cleanSpecs(input.specs),
    pros: safePros,
    cons: safeCons,
    alternativePhoneIds: safeAlts,
    updatedAt: serverTimestamp(),
    ...(options?.recordPriceHistory ? { priceUpdatedAt: serverTimestamp() } : {}),
  };

  try {
    const ref = doc(db, 'phones', id);
    if (isNew) {
      await setDoc(ref, {
        id,
        ...common,
        createdAt: serverTimestamp(),
        priceUpdatedAt: effectiveSource !== 'none' ? serverTimestamp() : null,
      });
    } else {
      await updateDoc(ref, common);
    }

    if (options?.recordPriceHistory) {
      const historyId = `ph-${Date.now()}`;
      const exchangeRate = options.exchangeRate ?? null;
      const computedSdgPrice = computePhoneSdgPrice(
        {
          usdPrice: normalizedUsd,
          manualSdgPrice: normalizedManual,
          priceSource: effectiveSource,
        },
        exchangeRate,
      );
      await setDoc(doc(db, 'phones', id, 'priceHistory', historyId), {
        id: historyId,
        usdPrice: normalizedUsd,
        exchangeRate,
        manualSdgPrice: normalizedManual,
        computedSdgPrice,
        priceSource: effectiveSource,
        note: (options.note || 'تحديث السعر').slice(0, 240),
        recordedAt: serverTimestamp(),
        recordedBy: uid.slice(0, 128),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deletePhone(phoneId: string): Promise<void> {
  const path = `phones/${phoneId}`;
  try {
    await deleteDoc(doc(db, 'phones', phoneId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchPriceHistory(phoneId: string): Promise<PriceHistoryEntry[]> {
  const path = `phones/${phoneId}/priceHistory`;
  try {
    const q = query(collection(db, path), orderBy('recordedAt', 'desc'), limit(25));
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        usdPrice: typeof d.usdPrice === 'number' ? d.usdPrice : null,
        exchangeRate: typeof d.exchangeRate === 'number' ? d.exchangeRate : null,
        manualSdgPrice: typeof d.manualSdgPrice === 'number' ? d.manualSdgPrice : null,
        computedSdgPrice: typeof d.computedSdgPrice === 'number' ? d.computedSdgPrice : null,
        priceSource:
          d.priceSource === 'auto' || d.priceSource === 'manual' ? d.priceSource : 'none',
        note: String(d.note ?? ''),
        recordedAt: (d.recordedAt as Timestamp) ?? null,
        recordedBy: String(d.recordedBy ?? ''),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function bulkUpdateExchangeRate(
  newRate: number,
  phones: Phone[],
  contactEmail: string,
  gaMeasurementId: string,
  searchConsoleCode: string,
  note: string,
): Promise<number> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('يجب تسجيل الدخول بحساب الإدارة أولاً.');
  if (!Number.isFinite(newRate) || newRate <= 0) {
    throw new Error('أدخل سعر صرف صالح أكبر من صفر.');
  }

  await saveSettings({
    exchangeRate: newRate,
    contactEmail,
    gaMeasurementId,
    searchConsoleCode,
    rateChanged: true,
  });

  const autoPhones = phones.filter(
    (p) => p.priceSource === 'auto' && p.usdPrice !== null && p.usdPrice > 0,
  );
  if (autoPhones.length === 0) return 0;

  try {
    const chunkSize = 200;
    let updatedCount = 0;
    for (let i = 0; i < autoPhones.length; i += chunkSize) {
      const chunk = autoPhones.slice(i, i + chunkSize);
      const batch = writeBatch(db);
      for (const phone of chunk) {
        const phoneRef = doc(db, 'phones', phone.id);
        batch.update(phoneRef, {
          updatedAt: serverTimestamp(),
          priceUpdatedAt: serverTimestamp(),
        });
        const entryId = `bulk-${Date.now()}-${updatedCount}`;
        const historyRef = doc(db, 'phones', phone.id, 'priceHistory', entryId);
        batch.set(historyRef, {
          id: entryId,
          usdPrice: phone.usdPrice,
          exchangeRate: newRate,
          manualSdgPrice: phone.manualSdgPrice,
          computedSdgPrice: Math.round((phone.usdPrice || 0) * newRate),
          priceSource: 'auto',
          note: (note || `تحديث جماعي لسعر الصرف إلى ${newRate}`).slice(0, 240),
          recordedAt: serverTimestamp(),
          recordedBy: uid.slice(0, 128),
        });
        updatedCount += 1;
      }
      await batch.commit();
    }
    return updatedCount;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'phones');
  }
}

function mapArticle(id: string, d: Record<string, unknown>): Article {
  return {
    id,
    slug: String(d.slug ?? id),
    title: String(d.title ?? ''),
    type: d.type === 'review' ? 'review' : 'article',
    excerpt: String(d.excerpt ?? ''),
    content: String(d.content ?? ''),
    coverImageUrl: String(d.coverImageUrl ?? ''),
    coverImageAlt: String(d.coverImageAlt ?? ''),
    relatedPhoneId: String(d.relatedPhoneId ?? ''),
    status: d.status === 'published' ? 'published' : 'draft',
    authorName: String(d.authorName ?? ''),
    createdAt: (d.createdAt as Timestamp) ?? null,
    updatedAt: (d.updatedAt as Timestamp) ?? null,
  };
}

export async function fetchPublishedArticles(): Promise<Article[]> {
  const path = 'articles';
  try {
    const q = query(collection(db, path), where('status', '==', 'published'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => mapArticle(docSnap.id, docSnap.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllArticlesAdmin(): Promise<Article[]> {
  const path = 'articles';
  try {
    const q = query(collection(db, path), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => mapArticle(docSnap.id, docSnap.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveArticle(
  input: Omit<Article, 'createdAt' | 'updatedAt'>,
  isNew: boolean,
): Promise<void> {
  const id = sanitizeId(input.id || input.slug || `art-${Date.now()}`);
  const path = `articles/${id}`;
  if (!isValidSafeHttpsUrl(input.coverImageUrl)) {
    throw new Error('رابط صورة الغلاف يجب أن يبدأ بـ https:// فقط.');
  }
  const common = {
    slug: slugifyLatin(input.slug || id).slice(0, 140),
    title: input.title.trim().slice(0, 180),
    type: input.type === 'review' ? 'review' : 'article',
    excerpt: input.excerpt.trim().slice(0, 500),
    content: input.content.trim().slice(0, 30000),
    coverImageUrl: input.coverImageUrl.trim().slice(0, 500),
    coverImageAlt: input.coverImageAlt.trim().slice(0, 200),
    relatedPhoneId: input.relatedPhoneId.trim().slice(0, 100),
    status: input.status === 'published' ? 'published' : 'draft',
    authorName: input.authorName.trim().slice(0, 100),
    updatedAt: serverTimestamp(),
  };
  try {
    const ref = doc(db, 'articles', id);
    if (isNew) {
      await setDoc(ref, { id, ...common, createdAt: serverTimestamp() });
    } else {
      await updateDoc(ref, common);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteArticle(articleId: string): Promise<void> {
  const path = `articles/${articleId}`;
  try {
    await deleteDoc(doc(db, 'articles', articleId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function mapApp(id: string, d: Record<string, unknown>): AppEntry {
  return {
    id,
    slug: String(d.slug ?? id),
    name: String(d.name ?? ''),
    category: String(d.category ?? ''),
    description: String(d.description ?? ''),
    iconUrl: String(d.iconUrl ?? ''),
    officialUrl: String(d.officialUrl ?? ''),
    platform:
      d.platform === 'Android' || d.platform === 'iOS' || d.platform === 'Both'
        ? d.platform
        : 'Both',
    status: d.status === 'published' ? 'published' : 'draft',
    sortOrder: Number(d.sortOrder ?? 0),
    createdAt: (d.createdAt as Timestamp) ?? null,
    updatedAt: (d.updatedAt as Timestamp) ?? null,
  };
}

export async function fetchPublishedApps(): Promise<AppEntry[]> {
  const path = 'apps';
  try {
    const q = query(collection(db, path), where('status', '==', 'published'), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => mapApp(docSnap.id, docSnap.data()))
      .sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllAppsAdmin(): Promise<AppEntry[]> {
  const path = 'apps';
  try {
    const q = query(collection(db, path), limit(200));
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => mapApp(docSnap.id, docSnap.data()))
      .sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveApp(
  input: Omit<AppEntry, 'createdAt' | 'updatedAt'>,
  isNew: boolean,
): Promise<void> {
  const id = sanitizeId(input.id || input.slug || input.name);
  const path = `apps/${id}`;
  if (!isValidSafeHttpsUrl(input.iconUrl) || !isValidSafeHttpsUrl(input.officialUrl)) {
    throw new Error('الروابط يجب أن تبدأ بـ https:// فقط.');
  }
  const common = {
    slug: slugifyLatin(input.slug || input.name).slice(0, 120),
    name: input.name.trim().slice(0, 120),
    category: input.category.trim().slice(0, 80),
    description: input.description.trim().slice(0, 1000),
    iconUrl: input.iconUrl.trim().slice(0, 500),
    officialUrl: input.officialUrl.trim().slice(0, 500),
    platform: input.platform,
    status: input.status === 'published' ? 'published' : 'draft',
    sortOrder: Math.max(0, Math.min(1000, Number(input.sortOrder) || 0)),
    updatedAt: serverTimestamp(),
  };
  try {
    const ref = doc(db, 'apps', id);
    if (isNew) {
      await setDoc(ref, { id, ...common, createdAt: serverTimestamp() });
    } else {
      await updateDoc(ref, common);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteApp(appId: string): Promise<void> {
  const path = `apps/${appId}`;
  try {
    await deleteDoc(doc(db, 'apps', appId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/* Admin-only explicit seeding: creates 7 brands first, then 20 draft modern phones without fabricating specs/prices */
export async function seedInitialCatalog(): Promise<{ brandsAdded: number; phonesAdded: number }> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('يجب تسجيل الدخول بحساب الإدارة أولاً.');

  let brandsAdded = 0;
  let phonesAdded = 0;

  try {
    const existingBrands = await getDocs(query(collection(db, 'brands'), limit(100)));
    const existingBrandIds = new Set(existingBrands.docs.map((d) => d.id));

    const brandBatch = writeBatch(db);
    for (const b of INITIAL_BRANDS) {
      if (!existingBrandIds.has(b.id)) {
        brandBatch.set(doc(db, 'brands', b.id), {
          id: b.id,
          name: b.name,
          nameAr: b.nameAr,
          slug: b.slug,
          logoUrl: '',
          parentCompanyName: b.parentCompanyName,
          parentLogoUrl: '',
          description: b.description,
          sortOrder: b.sortOrder,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        brandsAdded += 1;
      }
    }
    if (brandsAdded > 0) {
      await brandBatch.commit();
    }

    const existingPhones = await getDocs(query(collection(db, 'phones'), limit(200)));
    const existingPhoneIds = new Set(existingPhones.docs.map((d) => d.id));

    const phoneBatch = writeBatch(db);
    for (const p of INITIAL_DRAFT_PHONES) {
      if (!existingPhoneIds.has(p.id)) {
        phoneBatch.set(doc(db, 'phones', p.id), {
          id: p.id,
          slug: p.slug,
          brandId: p.brandId,
          name: p.name,
          modelCode: p.modelCode,
          status: 'draft',
          isFeatured: false,
          featuredOrder: p.featuredOrder,
          usageTags: p.usageTags,
          releaseYear: null,
          images: [],
          imageAlt: p.name,
          usdPrice: null,
          manualSdgPrice: null,
          priceSource: 'none',
          summary: '',
          specs: { ...EMPTY_SPECS },
          pros: [],
          cons: [],
          alternativePhoneIds: [],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          priceUpdatedAt: null,
        });
        phonesAdded += 1;
      }
    }
    if (phonesAdded > 0) {
      await phoneBatch.commit();
    }

    const settingsRef = doc(db, 'settings', 'public');
    const settingsSnap = await getDoc(settingsRef);
    if (!settingsSnap.exists()) {
      await setDoc(settingsRef, {
        exchangeRate: null,
        exchangeRateUpdatedAt: null,
        contactEmail: DEFAULT_CONTACT_EMAIL,
        gaMeasurementId: '',
        searchConsoleCode: '',
        updatedAt: serverTimestamp(),
        updatedBy: uid.slice(0, 128),
      });
    }

    return { brandsAdded, phonesAdded };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seed');
  }
}
