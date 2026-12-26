import type {
  FeedSource,
  ListingCategory,
  ListingCurrency,
  ListingType,
} from '../types';
import { SUDAN_CITIES } from './constants';
import { sanitizeId } from './format';

export interface ParsedFeedListing {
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
  status: 'draft' | 'published';
}

function clamp(text: string, maxLen: number): string {
  const cleaned = text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  return cleaned.length > maxLen ? `${cleaned.slice(0, maxLen - 1).trim()}…` : cleaned;
}

function safeHttps(url: unknown): string {
  if (typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed.startsWith('https://') || trimmed.length > 500) return '';
  return trimmed;
}

function simpleHash(input: string): string {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

function buildListingId(feedId: string, externalKey: string): string {
  const prefix = sanitizeId(feedId).slice(0, 32) || 'feed';
  const suffix = sanitizeId(externalKey).slice(0, 60);
  if (suffix && suffix.length >= 3) {
    return `${prefix}-${suffix}-${simpleHash(externalKey)}`.slice(0, 120);
  }
  return `${prefix}-${simpleHash(externalKey)}`.slice(0, 120);
}

function detectCategory(raw: string, fallback: ListingCategory): ListingCategory {
  const t = raw.toLowerCase();
  if (/(عقار|شقة|شقق|منزل|بيت|فيلا|أرض|ارض|مزرعة|عمارة|دكان|محل|مكتب|غرفة|سكن|real\s*estate|apartment|house|villa|land|property)/i.test(t)) {
    return 'realestate';
  }
  if (/(سيارة|سيارات|عربية|توسان|كورولا|برادو|هايلوكس|لاندكروزر|شاحنة|دراجة|موتر|car|cars|vehicle|toyota|hyundai|kia|sedan|suv)/i.test(t)) {
    return 'cars';
  }
  if (/(هاتف|جوال|موبايل|ايفون|آيفون|سامسونج|شاومي|لابتوب|كمبيوتر|شاشة|تابلت|سماعة|إلكترون|الكترون|phone|iphone|samsung|laptop|tablet|electronics)/i.test(t)) {
    return 'electronics';
  }
  if (/(خدمة|خدمات|صيانة|نقل|توصيل|تصميم|برمجة|تدريس|كهربائي|سباك|تنظيف|تركيب|استشار|service|repair|delivery|moving|cleaning|tutor)/i.test(t)) {
    return 'services';
  }
  return fallback;
}

function detectListingType(
  raw: string,
  defaultType: FeedSource['defaultType'],
): ListingType {
  if (defaultType !== 'auto') return defaultType;
  const t = raw.toLowerCase();
  if (/(إيجار|ايجار|للإيجار|للايجار|تأجير|مفروش|rent|rental|lease)/i.test(t)) {
    return 'rent';
  }
  if (/(خدمة|خدمات|صيانة|نقل|توصيل|تركيب|تنظيف|تصميم|برمجة|service|repair|delivery)/i.test(t)) {
    return 'service';
  }
  return 'sale';
}

function detectCity(raw: string, fallbackCity: string): string {
  for (const city of SUDAN_CITIES) {
    if (city === 'مدن أخرى') continue;
    if (raw.includes(city)) return city;
  }
  const lower = raw.toLowerCase();
  if (lower.includes('khartoum')) return 'الخرطوم';
  if (lower.includes('omdurman')) return 'أم درمان';
  if (lower.includes('bahri') || lower.includes('khartoum north')) return 'بحري';
  if (lower.includes('port sudan') || lower.includes('portsudan')) return 'بورتسودان';
  if (lower.includes('atbara')) return 'عطبرة';
  if (lower.includes('madani') || lower.includes('medani')) return 'ود مدني';
  if (lower.includes('kassala')) return 'كسلا';
  if (lower.includes('gadaref') || lower.includes('gedaref')) return 'القضارف';
  if (lower.includes('el obeid') || lower.includes('obied')) return 'الأبيض';
  if (lower.includes('dongola')) return 'دنقلا';
  if (lower.includes('shendi')) return 'شندي';
  if (lower.includes('kosti')) return 'كوستي';
  return fallbackCity.trim() || 'مدن أخرى';
}

function extractPriceAndCurrency(
  rawPrice: unknown,
  rawCurrency: unknown,
  fallbackText: string,
): { price: number | null; currency: ListingCurrency } {
  const curText = String(rawCurrency || '').toUpperCase();
  let currency: ListingCurrency =
    curText.includes('USD') || curText.includes('$') ? 'USD' : 'SDG';

  if (typeof rawPrice === 'number' && Number.isFinite(rawPrice) && rawPrice >= 0) {
    return { price: Math.min(rawPrice, 100000000000), currency };
  }

  const priceStr = typeof rawPrice === 'string' ? rawPrice.trim() : '';
  if (priceStr) {
    if (/\$|usd|دولار/i.test(priceStr)) currency = 'USD';
    const numMatch = priceStr.replace(/[,٬\s]/g, '').match(/\d+(?:\.\d+)?/);
    if (numMatch) {
      const val = Number(numMatch[0]);
      if (Number.isFinite(val) && val >= 0) {
        return { price: Math.min(val, 100000000000), currency };
      }
    }
  }

  // Fallback extraction from title/description
  const usdMatch = fallbackText.replace(/[,٬]/g, '').match(/\$\s*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*(?:USD|دولار)/i);
  if (usdMatch) {
    const val = Number(usdMatch[1] || usdMatch[2]);
    if (Number.isFinite(val) && val > 0) return { price: val, currency: 'USD' };
  }
  const sdgMatch = fallbackText.replace(/[,٬]/g, '').match(/(\d{3,11})\s*(?:ج\.?س|جنيه|SDG)/i);
  if (sdgMatch) {
    const val = Number(sdgMatch[1]);
    if (Number.isFinite(val) && val > 0) return { price: val, currency: 'SDG' };
  }

  return { price: null, currency };
}

function parseJsonFeed(rawText: string, source: FeedSource): ParsedFeedListing[] {
  const parsed = JSON.parse(rawText) as unknown;
  let items: unknown[] = [];
  if (Array.isArray(parsed)) {
    items = parsed;
  } else if (typeof parsed === 'object' && parsed !== null) {
    const obj = parsed as Record<string, unknown>;
    const candidate =
      obj.listings || obj.items || obj.ads || obj.results || obj.data || obj.entries;
    if (Array.isArray(candidate)) {
      items = candidate;
    } else if (candidate && typeof candidate === 'object') {
      const nested = candidate as Record<string, unknown>;
      const nestedArr = nested.items || nested.listings || nested.ads || nested.data;
      if (Array.isArray(nestedArr)) items = nestedArr;
    }
  }

  const out: ParsedFeedListing[] = [];
  for (const rawItem of items) {
    if (typeof rawItem !== 'object' || rawItem === null) continue;
    const item = rawItem as Record<string, unknown>;
    const title = clamp(String(item.title || item.name || item.headline || ''), 200);
    if (!title) continue;

    const description = clamp(String(item.description || item.summary || item.details || item.body || ''), 3000);
    const externalUrl = safeHttps(item.url || item.link || item.externalUrl || item.permalink);
    const externalIdRaw = String(item.id || item.externalId || item.sku || externalUrl || title);
    const imageUrl = safeHttps(
      item.imageUrl ||
        item.image ||
        item.thumbnail ||
        (Array.isArray(item.images) ? item.images[0] : ''),
    );

    const combinedText = `${item.category || ''} ${title} ${description}`;
    const cityRaw = String(item.city || item.location || item.region || '');
    const { price, currency } = extractPriceAndCurrency(
      item.price ?? item.amount,
      item.currency,
      `${title} ${description}`,
    );

    out.push({
      id: buildListingId(source.id, externalIdRaw),
      feedId: source.id,
      externalId: clamp(externalIdRaw, 128),
      sourceName: source.name,
      externalUrl,
      title,
      description,
      category: detectCategory(combinedText, source.defaultCategory),
      listingType: detectListingType(`${item.type || item.listingType || ''} ${title} ${description}`, source.defaultType),
      city: detectCity(`${cityRaw} ${title} ${description}`, source.defaultCity),
      price,
      currency,
      imageUrl,
      status: source.autoPublish ? 'published' : 'draft',
    });
  }
  return out;
}

function parseXmlFeed(rawText: string, source: FeedSource): ParsedFeedListing[] {
  const parser = new DOMParser();
  const doc = parser.parseFromString(rawText, 'application/xml');
  if (doc.querySelector('parsererror')) {
    throw new Error('تنسيق ملف التغذية XML غير صالح.');
  }

  const nodes = Array.from(doc.querySelectorAll('item, entry'));
  const out: ParsedFeedListing[] = [];

  for (const node of nodes) {
    const title = clamp(node.querySelector('title')?.textContent || '', 200);
    if (!title) continue;

    const description = clamp(
      node.querySelector('description, summary, content')?.textContent || '',
      3000,
    );
    const linkEl = node.querySelector('link');
    const rawLink = linkEl?.getAttribute('href') || linkEl?.textContent || '';
    const externalUrl = safeHttps(rawLink);
    const guid = (node.querySelector('guid, id')?.textContent || externalUrl || title).trim();

    const enclosure = node.querySelector('enclosure[url]');
    const mediaThumb = node.querySelector('thumbnail[url], content[url]');
    const rawImg =
      enclosure?.getAttribute('url') || mediaThumb?.getAttribute('url') || '';
    const imageUrl = safeHttps(rawImg);

    const catText = Array.from(node.querySelectorAll('category'))
      .map((el) => el.textContent || el.getAttribute('term') || '')
      .join(' ');

    const combinedText = `${catText} ${title} ${description}`;
    const { price, currency } = extractPriceAndCurrency(null, '', combinedText);

    out.push({
      id: buildListingId(source.id, guid),
      feedId: source.id,
      externalId: clamp(guid, 128),
      sourceName: source.name,
      externalUrl,
      title,
      description,
      category: detectCategory(combinedText, source.defaultCategory),
      listingType: detectListingType(combinedText, source.defaultType),
      city: detectCity(combinedText, source.defaultCity),
      price,
      currency,
      imageUrl,
      status: source.autoPublish ? 'published' : 'draft',
    });
  }
  return out;
}

export function parseOfficialFeedContent(
  rawText: string,
  source: FeedSource,
): ParsedFeedListing[] {
  const trimmed = rawText.trim();
  if (!trimmed) return [];

  if (source.format === 'json' || (source.format === 'auto' && (trimmed.startsWith('{') || trimmed.startsWith('[')))) {
    return parseJsonFeed(trimmed, source);
  }
  return parseXmlFeed(trimmed, source);
}

export async function fetchAndParseFeed(source: FeedSource): Promise<ParsedFeedListing[]> {
  if (!source.feedUrl || !source.feedUrl.startsWith('https://')) {
    throw new Error('يجب أن يبدأ رابط التغذية الرسمي بـ https://');
  }
  let res: Response;
  try {
    res = await fetch(source.feedUrl);
  } catch {
    throw new Error(
      'تعذر جلب الرابط مباشرة من المتصفح (قد يحتاج المصدر للسماح بالمشاركة الخارجية CORS). يمكنك رفع ملف التغذية أو لصقه مباشرة.',
    );
  }
  if (!res.ok) {
    throw new Error(`أرجع المصدر خطأ برقم ${res.status}. تحقق من الرابط الرسمي أو صلاحية الوصول.`);
  }
  const text = await res.text();
  return parseOfficialFeedContent(text, source);
}

export const SAMPLE_FEED_JSON = JSON.stringify(
  {
    listings: [
      {
        id: 'sample-101',
        title: 'شقة غرفتين وصالة للإيجار الشهري - بورتسودان',
        description: 'شقة نظيفة ومكيفة بالقرب من الخدمات، إيجار شهري مباشر من المالك.',
        category: 'عقارات',
        listingType: 'rent',
        city: 'بورتسودان',
        price: 850000,
        currency: 'SDG',
        imageUrl: '',
        url: 'https://example.com/listing/101',
      },
    ],
  },
  null,
  2,
);
