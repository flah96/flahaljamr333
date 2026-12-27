import type { Timestamp } from 'firebase/firestore';

export type ContentStatus = 'draft' | 'published';
export type UsageTag = 'camera' | 'gaming' | 'battery' | 'daily';
export type PriceSource = 'auto' | 'manual' | 'none';
export type ArticleType = 'article' | 'review';
export type AppPlatform = 'Android' | 'iOS' | 'Both';

export interface SiteSettings {
  exchangeRate: number | null;
  exchangeRateUpdatedAt: Timestamp | null;
  contactEmail: string;
  gaMeasurementId: string;
  searchConsoleCode: string;
  updatedAt: Timestamp | null;
  updatedBy: string;
}

export interface Brand {
  id: string;
  name: string;
  nameAr: string;
  slug: string;
  logoUrl: string;
  parentCompanyName: string;
  parentLogoUrl: string;
  description: string;
  sortOrder: number;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface PhoneSpecs {
  display: string;
  processor: string;
  ram: string;
  storage: string;
  rearCamera: string;
  frontCamera: string;
  battery: string;
  charging: string;
  os: string;
  network: string;
  weight: string;
  dimensions: string;
  protection: string;
  audio: string;
  connectivity: string;
}

export interface Phone {
  id: string;
  slug: string;
  brandId: string;
  name: string;
  modelCode: string;
  status: ContentStatus;
  isFeatured: boolean;
  featuredOrder: number;
  usageTags: UsageTag[];
  releaseYear: number | null;
  images: string[];
  imageAlt: string;
  usdPrice: number | null;
  manualSdgPrice: number | null;
  priceSource: PriceSource;
  summary: string;
  specs: PhoneSpecs;
  pros: string[];
  cons: string[];
  alternativePhoneIds: string[];
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
  priceUpdatedAt: Timestamp | null;
}

export interface PriceHistoryEntry {
  id: string;
  usdPrice: number | null;
  exchangeRate: number | null;
  manualSdgPrice: number | null;
  computedSdgPrice: number | null;
  priceSource: PriceSource;
  note: string;
  recordedAt: Timestamp | null;
  recordedBy: string;
}

export interface Article {
  id: string;
  slug: string;
  title: string;
  type: ArticleType;
  excerpt: string;
  content: string;
  coverImageUrl: string;
  coverImageAlt: string;
  relatedPhoneId: string;
  status: ContentStatus;
  authorName: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface AppEntry {
  id: string;
  slug: string;
  name: string;
  category: string;
  description: string;
  iconUrl: string;
  officialUrl: string;
  platform: AppPlatform;
  status: ContentStatus;
  sortOrder: number;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

/* Official partner feed integration & Sudan buy/rent/services/media listings */
export type ListingCategory =
  | 'realestate'
  | 'cars'
  | 'electronics'
  | 'services'
  | 'products'
  | 'general';
export type ListingType = 'sale' | 'rent' | 'service' | 'post';
export type ListingCurrency = 'SDG' | 'USD';
export type FeedFormat = 'auto' | 'json' | 'rss';
export type FeedDefaultType = 'auto' | ListingType;

export interface CustomSection {
  id: string;
  name: string;
  sortOrder: number;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface FeedSource {
  id: string;
  name: string;
  feedUrl: string;
  format: FeedFormat;
  defaultCategory: ListingCategory;
  defaultType: FeedDefaultType;
  defaultCity: string;
  sectionId: string;
  autoPublish: boolean;
  active: boolean;
  lastSyncedAt: Timestamp | null;
  lastSyncSummary: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface Listing {
  id: string;
  feedId: string;
  externalId: string;
  sourceName: string;
  externalUrl: string;
  title: string;
  description: string;
  category: ListingCategory;
  listingType: ListingType;
  city: string;
  price: number | null;
  currency: ListingCurrency;
  imageUrl: string;
  videoUrl: string;
  mediaUrls: string[];
  sectionId: string;
  status: ContentStatus;
  publishedAt: Timestamp | null;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

/* Extension points for future commerce and direct contact modules */
export interface FutureCommerceExtension {
  inStock?: boolean;
  localSellersEnabled?: boolean;
}
