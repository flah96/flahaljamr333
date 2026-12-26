import type { UsageTag } from '../types';

export interface SeedBrandInput {
  id: string;
  name: string;
  nameAr: string;
  slug: string;
  parentCompanyName: string;
  description: string;
  sortOrder: number;
}

export interface SeedPhoneInput {
  id: string;
  slug: string;
  brandId: string;
  name: string;
  modelCode: string;
  usageTags: UsageTag[];
  featuredOrder: number;
}

export const INITIAL_BRANDS: SeedBrandInput[] = [
  {
    id: 'samsung',
    name: 'Samsung',
    nameAr: 'سامسونج',
    slug: 'samsung',
    parentCompanyName: 'Samsung Group',
    description: 'هواتف Galaxy الرائدة والمتوسطة والاقتصادية.',
    sortOrder: 1,
  },
  {
    id: 'honor',
    name: 'Honor',
    nameAr: 'هونر',
    slug: 'honor',
    parentCompanyName: 'Shenzhen Zhixin New Information Technology',
    description: 'هواتف Honor بسلاسل Magic وX وNumber.',
    sortOrder: 2,
  },
  {
    id: 'xiaomi',
    name: 'Xiaomi',
    nameAr: 'شاومي',
    slug: 'xiaomi',
    parentCompanyName: 'Xiaomi Corporation',
    description: 'هواتف Xiaomi وRedmi وPOCO بمختلف الفئات.',
    sortOrder: 3,
  },
  {
    id: 'huawei',
    name: 'Huawei',
    nameAr: 'هواوي',
    slug: 'huawei',
    parentCompanyName: 'Huawei Technologies',
    description: 'هواتف Pura وMate وnova من هواوي.',
    sortOrder: 4,
  },
  {
    id: 'realme',
    name: 'Realme',
    nameAr: 'ريلمي',
    slug: 'realme',
    parentCompanyName: 'BBK / Oplus Ecosystem',
    description: 'هواتف Realme بسلاسل GT وNumber وC.',
    sortOrder: 5,
  },
  {
    id: 'tecno',
    name: 'Tecno',
    nameAr: 'تكنو',
    slug: 'tecno',
    parentCompanyName: 'Transsion Holdings',
    description: 'هواتف Camon وSpark وPova من تكنو.',
    sortOrder: 6,
  },
  {
    id: 'infinix',
    name: 'Infinix',
    nameAr: 'إنفينكس',
    slug: 'infinix',
    parentCompanyName: 'Transsion Holdings',
    description: 'هواتف Note وGT وHot وSmart من إنفينكس.',
    sortOrder: 7,
  },
];

/* 20 modern smartphones — ALL start as draft with empty specs, prices, and images until admin approves */
export const INITIAL_DRAFT_PHONES: SeedPhoneInput[] = [
  { id: 'samsung-galaxy-s25-ultra', slug: 'samsung-galaxy-s25-ultra', brandId: 'samsung', name: 'Samsung Galaxy S25 Ultra', modelCode: '', usageTags: ['camera', 'gaming'], featuredOrder: 1 },
  { id: 'samsung-galaxy-s25', slug: 'samsung-galaxy-s25', brandId: 'samsung', name: 'Samsung Galaxy S25', modelCode: '', usageTags: ['daily', 'camera'], featuredOrder: 2 },
  { id: 'samsung-galaxy-a56-5g', slug: 'samsung-galaxy-a56-5g', brandId: 'samsung', name: 'Samsung Galaxy A56 5G', modelCode: '', usageTags: ['daily', 'battery'], featuredOrder: 3 },
  { id: 'samsung-galaxy-a36-5g', slug: 'samsung-galaxy-a36-5g', brandId: 'samsung', name: 'Samsung Galaxy A36 5G', modelCode: '', usageTags: ['daily', 'battery'], featuredOrder: 4 },

  { id: 'honor-magic7-pro', slug: 'honor-magic7-pro', brandId: 'honor', name: 'Honor Magic7 Pro', modelCode: '', usageTags: ['camera', 'gaming'], featuredOrder: 5 },
  { id: 'honor-200-pro', slug: 'honor-200-pro', brandId: 'honor', name: 'Honor 200 Pro', modelCode: '', usageTags: ['camera'], featuredOrder: 6 },
  { id: 'honor-x9c', slug: 'honor-x9c', brandId: 'honor', name: 'Honor X9c', modelCode: '', usageTags: ['battery', 'daily'], featuredOrder: 7 },

  { id: 'xiaomi-15-ultra', slug: 'xiaomi-15-ultra', brandId: 'xiaomi', name: 'Xiaomi 15 Ultra', modelCode: '', usageTags: ['camera', 'gaming'], featuredOrder: 8 },
  { id: 'xiaomi-redmi-note-14-pro-plus', slug: 'xiaomi-redmi-note-14-pro-plus', brandId: 'xiaomi', name: 'Xiaomi Redmi Note 14 Pro+', modelCode: '', usageTags: ['camera', 'battery'], featuredOrder: 9 },
  { id: 'xiaomi-redmi-note-14', slug: 'xiaomi-redmi-note-14', brandId: 'xiaomi', name: 'Xiaomi Redmi Note 14', modelCode: '', usageTags: ['daily', 'battery'], featuredOrder: 10 },
  { id: 'xiaomi-poco-x7-pro', slug: 'xiaomi-poco-x7-pro', brandId: 'xiaomi', name: 'POCO X7 Pro', modelCode: '', usageTags: ['gaming', 'battery'], featuredOrder: 11 },

  { id: 'huawei-pura-70-ultra', slug: 'huawei-pura-70-ultra', brandId: 'huawei', name: 'Huawei Pura 70 Ultra', modelCode: '', usageTags: ['camera'], featuredOrder: 12 },
  { id: 'huawei-nova-13-pro', slug: 'huawei-nova-13-pro', brandId: 'huawei', name: 'Huawei nova 13 Pro', modelCode: '', usageTags: ['camera', 'daily'], featuredOrder: 13 },

  { id: 'realme-gt-7-pro', slug: 'realme-gt-7-pro', brandId: 'realme', name: 'Realme GT 7 Pro', modelCode: '', usageTags: ['gaming', 'battery'], featuredOrder: 14 },
  { id: 'realme-14-pro-plus', slug: 'realme-14-pro-plus', brandId: 'realme', name: 'Realme 14 Pro+', modelCode: '', usageTags: ['camera', 'battery'], featuredOrder: 15 },
  { id: 'realme-c75', slug: 'realme-c75', brandId: 'realme', name: 'Realme C75', modelCode: '', usageTags: ['battery', 'daily'], featuredOrder: 16 },

  { id: 'tecno-camon-40-pro', slug: 'tecno-camon-40-pro', brandId: 'tecno', name: 'Tecno Camon 40 Pro', modelCode: '', usageTags: ['camera', 'daily'], featuredOrder: 17 },
  { id: 'tecno-pova-6-pro', slug: 'tecno-pova-6-pro', brandId: 'tecno', name: 'Tecno Pova 6 Pro', modelCode: '', usageTags: ['gaming', 'battery'], featuredOrder: 18 },

  { id: 'infinix-gt-20-pro', slug: 'infinix-gt-20-pro', brandId: 'infinix', name: 'Infinix GT 20 Pro', modelCode: '', usageTags: ['gaming'], featuredOrder: 19 },
  { id: 'infinix-note-40-pro', slug: 'infinix-note-40-pro', brandId: 'infinix', name: 'Infinix Note 40 Pro', modelCode: '', usageTags: ['battery', 'daily'], featuredOrder: 20 },
];
