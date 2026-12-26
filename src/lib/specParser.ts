import type { Brand, PhoneSpecs, UsageTag } from '../types';
import { sanitizeId, slugifyLatin } from './format';

export interface ParsedPasteResult {
  name?: string;
  modelCode?: string;
  releaseYear?: number | null;
  usdPrice?: number | null;
  imageUrl?: string;
  summary?: string;
  specs: Partial<PhoneSpecs>;
  matchedFieldsCount: number;
}

export interface BulkPhoneImportRow {
  id: string;
  slug: string;
  brandId: string;
  name: string;
  modelCode: string;
  status: 'draft' | 'published';
  releaseYear: number | null;
  usdPrice: number | null;
  manualSdgPrice: number | null;
  priceSource: 'auto' | 'manual' | 'none';
  imageUrl: string;
  summary: string;
  usageTags: UsageTag[];
  specs: Partial<PhoneSpecs>;
}

const MAX_LEN: Record<keyof PhoneSpecs, number> = {
  display: 240,
  processor: 240,
  ram: 160,
  storage: 160,
  rearCamera: 240,
  frontCamera: 240,
  battery: 200,
  charging: 200,
  os: 160,
  network: 160,
  weight: 120,
  dimensions: 160,
  protection: 160,
  audio: 160,
  connectivity: 240,
};

function clamp(text: string, maxLen: number): string {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  return cleaned.length > maxLen ? `${cleaned.slice(0, maxLen - 1).trim()}…` : cleaned;
}

function safeHttps(url: unknown): string {
  if (typeof url !== 'string') return '';
  const t = url.trim();
  return t.startsWith('https://') && t.length <= 500 ? t : '';
}

const LABEL_MAP: { key: keyof PhoneSpecs; patterns: RegExp[] }[] = [
  {
    key: 'display',
    patterns: [/^(?:display|screen|الشاشة|حجم الشاشة|شاشة)\s*[:\-–|\t]\s*(.+)$/i],
  },
  {
    key: 'processor',
    patterns: [/^(?:chipset|processor|soc|cpu|المعالج|معالج|الشريحة)\s*[:\-–|\t]\s*(.+)$/i],
  },
  {
    key: 'ram',
    patterns: [/^(?:ram|memory|الرام|الذاكرة العشوائية|رام)\s*[:\-–|\t]\s*(.+)$/i],
  },
  {
    key: 'storage',
    patterns: [/^(?:storage|internal|rom|التخزين|المساحة الداخلية|السعة الداخلية|الذاكرة الداخلية)\s*[:\-–|\t]\s*(.+)$/i],
  },
  {
    key: 'rearCamera',
    patterns: [/^(?:main camera|rear camera|back camera|camera|cameras|الكاميرا الخلفية|الكاميرا الأساسية|كاميرا خلفية)\s*[:\-–|\t]\s*(.+)$/i],
  },
  {
    key: 'frontCamera',
    patterns: [/^(?:selfie camera|front camera|selfie|الكاميرا الأمامية|السيلفي|كاميرا السيلفي|كاميرا أمامية)\s*[:\-–|\t]\s*(.+)$/i],
  },
  {
    key: 'battery',
    patterns: [/^(?:battery|battery type|البطارية|سعة البطارية|بطارية)\s*[:\-–|\t]\s*(.+)$/i],
  },
  {
    key: 'charging',
    patterns: [/^(?:charging|fast charging|charge|الشحن|الشحن السريع|سرعة الشحن)\s*[:\-–|\t]\s*(.+)$/i],
  },
  {
    key: 'os',
    patterns: [/^(?:os|operating system|software|النظام|نظام التشغيل)\s*[:\-–|\t]\s*(.+)$/i],
  },
  {
    key: 'network',
    patterns: [/^(?:network|networks|technology|الشبكة|الشبكات|الاتصال الخلوي)\s*[:\-–|\t]\s*(.+)$/i],
  },
  {
    key: 'weight',
    patterns: [/^(?:weight|الوزن|وزن)\s*[:\-–|\t]\s*(.+)$/i],
  },
  {
    key: 'dimensions',
    patterns: [/^(?:dimensions|size|body|الأبعاد|أبعاد|المقاسات)\s*[:\-–|\t]\s*(.+)$/i],
  },
  {
    key: 'protection',
    patterns: [/^(?:protection|build|durability|water resistance|ip rating|الحماية|المقاومة|مقاومة الماء)\s*[:\-–|\t]\s*(.+)$/i],
  },
  {
    key: 'audio',
    patterns: [/^(?:sound|audio|speakers|loudspeaker|الصوت|السماعات)\s*[:\-–|\t]\s*(.+)$/i],
  },
  {
    key: 'connectivity',
    patterns: [/^(?:comms|connectivity|wlan|wifi|wi-fi|bluetooth|usb|nfc|الاتصال|التوصيل|البلوتوث)\s*[:\-–|\t]\s*(.+)$/i],
  },
];

export function parsePastedPhoneSpecs(rawText: string): ParsedPasteResult {
  const specs: Partial<PhoneSpecs> = {};
  let name: string | undefined;
  let modelCode: string | undefined;
  let releaseYear: number | null | undefined;
  let usdPrice: number | null | undefined;
  let imageUrl: string | undefined;

  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*[-•*]\s*/, '').trim())
    .filter(Boolean);

  for (const line of lines) {
    // Detect standalone HTTPS image URL
    if (!imageUrl && /^https:\/\/.+\.(?:jpg|jpeg|png|webp|avif)/i.test(line)) {
      imageUrl = safeHttps(line);
      continue;
    }

    // Name
    const nameMatch = line.match(/^(?:name|phone|model|device|الاسم|اسم الهاتف|الهاتف)\s*[:\-–|\t]\s*(.+)$/i);
    if (nameMatch) {
      name = clamp(nameMatch[1], 140);
      continue;
    }

    // Model code
    const modelMatch = line.match(/^(?:model number|model code|models|رمز الموديل|رقم الموديل|الموديل)\s*[:\-–|\t]\s*(.+)$/i);
    if (modelMatch) {
      modelCode = clamp(modelMatch[1], 80);
      continue;
    }

    // Release year
    const relMatch = line.match(/^(?:released|announced|launch|release date|سنة الإصدار|تاريخ الإصدار|الإصدار)\s*[:\-–|\t]\s*(.+)$/i);
    if (relMatch) {
      const ym = relMatch[1].match(/\b(201[5-9]|202[0-9]|203[0-9])\b/);
      if (ym) releaseYear = Number(ym[1]);
      continue;
    }

    // Price USD
    const priceMatch = line.match(/^(?:price|usd|السعر|سعر)\s*[:\-–|\t]\s*(.+)$/i);
    if (priceMatch) {
      const pm = priceMatch[1].replace(/,/g, '').match(/\$\s*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*(?:usd|دولار)/i);
      if (pm) {
        const val = Number(pm[1] || pm[2]);
        if (Number.isFinite(val) && val > 0 && val <= 20000) usdPrice = val;
      }
      continue;
    }

    // Spec fields
    for (const entry of LABEL_MAP) {
      let matched = false;
      for (const rx of entry.patterns) {
        const m = line.match(rx);
        if (m && m[1].trim()) {
          const val = clamp(m[1], MAX_LEN[entry.key]);
          specs[entry.key] = specs[entry.key]
            ? clamp(`${specs[entry.key]} / ${val}`, MAX_LEN[entry.key])
            : val;
          matched = true;
          break;
        }
      }
      if (matched) break;
    }
  }

  // Fallback heuristics for unstructured pasted specs blocks
  const joined = rawText.replace(/\s+/g, ' ');
  if (!specs.battery) {
    const bm = joined.match(/\b(\d{4,5}\s*mAh)\b/i);
    if (bm) specs.battery = bm[1];
  }
  if (!specs.charging) {
    const cm = joined.match(/\b(\d{2,3}\s*W\s*(?:wired|fast|charging)?)\b/i);
    if (cm) specs.charging = clamp(cm[1], MAX_LEN.charging);
  }
  if (!specs.display) {
    const dm = joined.match(/\b(\d\.\d{1,2}\s*(?:inches|inch|in|"|بوصة)[^,.]{0,40})/i);
    if (dm) specs.display = clamp(dm[1], MAX_LEN.display);
  }
  if (!specs.weight) {
    const wm = joined.match(/\b(1[0-9]{2}|2[0-9]{2}|3[0-9]{2})(?:\.\d)?\s*(?:g|grams|جم|جرام)\b/i);
    if (wm) specs.weight = clamp(wm[0], MAX_LEN.weight);
  }
  if (!releaseYear) {
    const ym = joined.match(/\b(202[0-9]|201[89])\b/);
    if (ym) releaseYear = Number(ym[1]);
  }
  if (usdPrice === undefined) {
    const pm = joined.match(/\$\s*(\d{2,4}(?:\.\d{1,2})?)/);
    if (pm) {
      const val = Number(pm[1]);
      if (Number.isFinite(val) && val >= 40 && val <= 5000) usdPrice = val;
    }
  }

  const matchedFieldsCount =
    Object.values(specs).filter(Boolean).length +
    (name ? 1 : 0) +
    (modelCode ? 1 : 0) +
    (releaseYear ? 1 : 0) +
    (usdPrice ? 1 : 0) +
    (imageUrl ? 1 : 0);

  return { name, modelCode, releaseYear, usdPrice, imageUrl, specs, matchedFieldsCount };
}

function resolveBrandId(rawBrand: string, brands: Brand[]): string {
  const clean = rawBrand.trim().toLowerCase();
  const byMatch = brands.find(
    (b) =>
      b.id.toLowerCase() === clean ||
      b.slug.toLowerCase() === clean ||
      b.name.toLowerCase() === clean ||
      b.nameAr.toLowerCase() === clean ||
      clean.includes(b.name.toLowerCase()),
  );
  return byMatch?.id || brands[0]?.id || '';
}

function parseUsageTags(val: unknown): UsageTag[] {
  const allowed: UsageTag[] = ['camera', 'gaming', 'battery', 'daily'];
  if (Array.isArray(val)) {
    return val.filter((t): t is UsageTag => allowed.includes(t as UsageTag)).slice(0, 5);
  }
  if (typeof val === 'string') {
    return val
      .split(/[,/|]/)
      .map((t) => t.trim().toLowerCase())
      .filter((t): t is UsageTag => allowed.includes(t as UsageTag))
      .slice(0, 5);
  }
  return [];
}

export const BULK_IMPORT_TEMPLATE_JSON = JSON.stringify(
  [
    {
      name: 'Samsung Galaxy A56 5G',
      brand: 'Samsung',
      releaseYear: 2025,
      usdPrice: 449,
      imageUrl: '',
      status: 'draft',
      usageTags: ['daily', 'battery'],
      specs: {
        display: '6.7 Super AMOLED 120Hz',
        processor: 'Exynos 1580',
        ram: '8GB / 12GB',
        storage: '128GB / 256GB',
        rearCamera: '50MP + 12MP + 5MP',
        frontCamera: '12MP',
        battery: '5000 mAh',
        charging: '45W',
      },
    },
  ],
  null,
  2,
);

export function parseBulkPhonesInput(
  rawText: string,
  brands: Brand[],
): BulkPhoneImportRow[] {
  const trimmed = rawText.trim();
  if (!trimmed) return [];

  // JSON array or single object
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    const parsed = JSON.parse(trimmed) as unknown;
    const arr = Array.isArray(parsed) ? parsed : [parsed];
    return arr
      .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null)
      .map((item) => {
        const name = clamp(String(item.name || '').trim(), 140);
        if (!name) return null;
        const brandRaw = String(item.brandId || item.brand || name);
        const usdNum = item.usdPrice !== undefined && item.usdPrice !== null && item.usdPrice !== ''
          ? Number(item.usdPrice)
          : null;
        const manualNum =
          item.manualSdgPrice !== undefined && item.manualSdgPrice !== null && item.manualSdgPrice !== ''
            ? Number(item.manualSdgPrice)
            : null;
        const priceSource: 'auto' | 'manual' | 'none' =
          item.priceSource === 'manual' && manualNum
            ? 'manual'
            : usdNum && Number.isFinite(usdNum)
              ? 'auto'
              : 'none';
        const rawSpecs =
          typeof item.specs === 'object' && item.specs !== null
            ? (item.specs as Record<string, unknown>)
            : {};
        const specs: Partial<PhoneSpecs> = {};
        (Object.keys(MAX_LEN) as (keyof PhoneSpecs)[]).forEach((k) => {
          const v = rawSpecs[k];
          if (typeof v === 'string' && v.trim()) specs[k] = clamp(v, MAX_LEN[k]);
        });
        const yearNum = item.releaseYear ? Number(item.releaseYear) : null;
        return {
          id: sanitizeId(String(item.id || item.slug || name)),
          slug: slugifyLatin(String(item.slug || name)),
          brandId: resolveBrandId(brandRaw, brands),
          name,
          modelCode: clamp(String(item.modelCode || ''), 80),
          status: item.status === 'published' ? 'published' : 'draft',
          releaseYear: yearNum && yearNum >= 2015 && yearNum <= 2040 ? yearNum : null,
          usdPrice: usdNum && Number.isFinite(usdNum) && usdNum >= 0 ? usdNum : null,
          manualSdgPrice: manualNum && Number.isFinite(manualNum) && manualNum >= 0 ? manualNum : null,
          priceSource,
          imageUrl: safeHttps(item.imageUrl || (Array.isArray(item.images) ? item.images[0] : '')),
          summary: clamp(String(item.summary || ''), 1200),
          usageTags: parseUsageTags(item.usageTags),
          specs,
        } satisfies BulkPhoneImportRow;
      })
      .filter((row): row is BulkPhoneImportRow => row !== null);
  }

  // CSV / TSV fallback: name, brand, usdPrice, display, processor, ram, storage, battery, charging
  const lines = trimmed.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const rows: BulkPhoneImportRow[] = [];
  for (const line of lines) {
    const sep = line.includes('\t') ? '\t' : line.includes(';') ? ';' : ',';
    const cols = line.split(sep).map((c) => c.trim());
    if (!cols[0] || /^(name|الاسم)/i.test(cols[0])) continue;
    const name = clamp(cols[0], 140);
    const usdNum = cols[2] ? Number(cols[2].replace(/[$,]/g, '')) : null;
    rows.push({
      id: sanitizeId(name),
      slug: slugifyLatin(name),
      brandId: resolveBrandId(cols[1] || name, brands),
      name,
      modelCode: '',
      status: 'draft',
      releaseYear: null,
      usdPrice: usdNum && Number.isFinite(usdNum) && usdNum > 0 ? usdNum : null,
      manualSdgPrice: null,
      priceSource: usdNum && Number.isFinite(usdNum) && usdNum > 0 ? 'auto' : 'none',
      imageUrl: safeHttps(cols[9]),
      summary: '',
      usageTags: ['daily'],
      specs: {
        ...(cols[3] ? { display: clamp(cols[3], MAX_LEN.display) } : {}),
        ...(cols[4] ? { processor: clamp(cols[4], MAX_LEN.processor) } : {}),
        ...(cols[5] ? { ram: clamp(cols[5], MAX_LEN.ram) } : {}),
        ...(cols[6] ? { storage: clamp(cols[6], MAX_LEN.storage) } : {}),
        ...(cols[7] ? { battery: clamp(cols[7], MAX_LEN.battery) } : {}),
        ...(cols[8] ? { charging: clamp(cols[8], MAX_LEN.charging) } : {}),
      },
    });
  }
  return rows;
}
