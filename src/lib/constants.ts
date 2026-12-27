import type { FeedFormat, ListingCategory, ListingType, PhoneSpecs, UsageTag } from '../types';

export const FALLBACK_PHONE_IMAGE = '/src/assets/images/phone_fallback_celadon_1798268764140.jpg';
export const FALLBACK_LISTING_IMAGE = '/src/assets/images/phone_fallback_celadon_1798268764140.jpg';
export const FALLBACK_OG_IMAGE = '/src/assets/images/sudnoya_og_banner_1798268764563.jpg';
export const FALLBACK_ARTICLE_IMAGE = '/src/assets/images/article_guide_cover_1798268764781.jpg';
export const FALLBACK_APP_IMAGE = '/src/assets/images/apps_review_cover_1798268765783.jpg';

export const DEFAULT_CONTACT_EMAIL = 'flah.king4@gmail.com';

export const LISTING_CATEGORY_LABELS: Record<ListingCategory, string> = {
  p1: 'الأول الابتدائي',
  p2: 'الثاني الابتدائي',
  p3: 'الثالث الابتدائي',
  p4: 'الرابع الابتدائي',
  p5: 'الخامس الابتدائي',
  p6: 'السادس الابتدائي',
  m1: 'الأول المتوسط',
  m2: 'الثاني المتوسط',
  m3: 'الثالث المتوسط',
  s1: 'الأول الثانوي',
  s2: 'الثاني الثانوي',
  s3: 'الثالث الثانوي',
  exams: 'امتحانات الشهادة السودانية',
  general: 'مواد عامة',
};

export const LISTING_CATEGORIES = Object.keys(LISTING_CATEGORY_LABELS) as ListingCategory[];

export const LISTING_TYPE_LABELS: Record<ListingType, string> = {
  sale: 'بيع',
  rent: 'إيجار',
  service: 'خدمة',
  post: 'منشور',
};

export const FEED_FORMAT_LABELS: Record<FeedFormat, string> = {
  auto: 'تلقائي',
  json: 'رابط بيانات JSON',
  rss: 'تغذية RSS / XML',
};

export const SUDAN_CITIES = [
  'الخرطوم',
  'أم درمان',
  'بحري',
  'بورتسودان',
  'عطبرة',
  'ود مدني',
  'كسلا',
  'القضارف',
  'الأبيض',
  'دنقلا',
  'شندي',
  'كوستي',
  'مدن أخرى',
];

export const USAGE_LABELS: Record<UsageTag, string> = {
  camera: 'كاميرا',
  gaming: 'ألعاب',
  battery: 'بطارية',
  daily: 'استخدام يومي',
};

export const USAGE_DESCRIPTIONS: Record<UsageTag, string> = {
  camera: 'هواتف تركز على جودة التصوير الثابت والفيديو وعدسات متعددة الاستخدام.',
  gaming: 'معالجات سريعة وشاشات بمعدل تحديث مرتفع لتجربة ألعاب سلسة.',
  battery: 'سعات بطارية كبيرة وشحن سريع يناسبان الاستخدام الطويل وانقطاع الكهرباء.',
  daily: 'خيارات متوازنة للتصفح والتطبيقات اليومية والعمل.',
};

export const SPEC_LABELS: { key: keyof PhoneSpecs; label: string }[] = [
  { key: 'display', label: 'الشاشة' },
  { key: 'processor', label: 'المعالج' },
  { key: 'ram', label: 'الذاكرة العشوائية (RAM)' },
  { key: 'storage', label: 'التخزين الداخلي' },
  { key: 'rearCamera', label: 'الكاميرا الخلفية' },
  { key: 'frontCamera', label: 'الكاميرا الأمامية' },
  { key: 'battery', label: 'البطارية' },
  { key: 'charging', label: 'الشحن' },
  { key: 'os', label: 'نظام التشغيل' },
  { key: 'network', label: 'الشبكات' },
  { key: 'weight', label: 'الوزن' },
  { key: 'dimensions', label: 'الأبعاد' },
  { key: 'protection', label: 'الحماية ومقاومة الماء' },
  { key: 'audio', label: 'الصوت' },
  { key: 'connectivity', label: 'الاتصال والمستشعرات' },
];

export const EMPTY_SPECS: PhoneSpecs = {
  display: '',
  processor: '',
  ram: '',
  storage: '',
  rearCamera: '',
  frontCamera: '',
  battery: '',
  charging: '',
  os: '',
  network: '',
  weight: '',
  dimensions: '',
  protection: '',
  audio: '',
  connectivity: '',
};

export interface PriceTier {
  id: string;
  label: string;
  minUsd: number;
  maxUsd: number | null;
  description: string;
}

export const PRICE_TIERS: PriceTier[] = [
  {
    id: 'budget',
    label: 'الفئة الاقتصادية',
    minUsd: 0,
    maxUsd: 200,
    description: 'خيارات عملية بميزانية مناسبة للاستخدام الأساسي.',
  },
  {
    id: 'mid',
    label: 'الفئة المتوسطة',
    minUsd: 200,
    maxUsd: 450,
    description: 'توازن قوي بين الأداء والشاشة والكاميرا مقابل السعر.',
  },
  {
    id: 'upper',
    label: 'الفئة فوق المتوسطة',
    minUsd: 450,
    maxUsd: 750,
    description: 'مزايا قريبة من الهواتف الرائدة بتكلفة أقل.',
  },
  {
    id: 'flagship',
    label: 'الفئة الرائدة',
    minUsd: 750,
    maxUsd: null,
    description: 'أعلى مواصفات الشاشة والتصوير والأداء.',
  },
];

export function isValidSafeHttpsUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function safeExternalHref(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}
