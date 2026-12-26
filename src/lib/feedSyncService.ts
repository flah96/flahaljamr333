import type {
  FeedSource,
  ListingCategory,
  ListingCurrency,
  ListingType,
} from '../types';
import { SUDAN_CITIES } from './constants';
import { sanitizeId } from './format';
import { findFirstVideoUrlInText, getVideoThumbnail, looksLikeVideoUrl } from './mediaUtils';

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
  videoUrl: string;
  mediaUrls: string[];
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
  return fallback || 'general';
}

function detectListingType(
  raw: string,
  defaultType: FeedSource['defaultType'],
  category: ListingCategory,
  hasPrice: boolean,
): ListingType {
  if (defaultType !== 'auto') return defaultType;
  const t = raw.toLowerCase();
  if (/(إيجار|ايجار|للإيجار|للايجار|تأجير|مفروش|rent|rental|lease)/i.test(t)) {
    return 'rent';
  }
  if (/(خدمة|خدمات|صيانة|نقل|توصيل|تركيب|تنظيف|تصميم|برمجة|service|repair|delivery)/i.test(t)) {
    return 'service';
  }
  if (/(للبيع|بيع|شراء|for\s*sale|buy)/i.test(t)) {
    return 'sale';
  }
  if (category === 'general' && !hasPrice) return 'post';
  return hasPrice ? 'sale' : 'post';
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

function extractImages(item: Record<string, unknown>): string[] {
  const found: string[] = [];
  const push = (val: unknown) => {
    if (found.length >= 8) return;
    if (typeof val === 'string') {
      const valid = safeHttps(val);
      if (valid && !found.includes(valid)) found.push(valid);
    } else if (val && typeof val === 'object') {
      const obj = val as Record<string, unknown>;
      const valid = safeHttps(obj.url || obj.src || obj.href);
      if (valid && !found.includes(valid)) found.push(valid);
    }
  };

  for (const c of [
    item.imageUrl,
    item.image,
    item.thumbnail,
    item.thumbnailUrl,
    item.photo,
    item.img,
    item.coverImage,
  ]) {
    push(c);
  }
  for (const list of [item.images, item.photos, item.media, item.mediaUrls]) {
    if (!Array.isArray(list)) continue;
    for (const entry of list) {
      push(entry);
      if (found.length >= 8) break;
    }
  }
  return found;
}

function extractVideoUrl(item: Record<string, unknown>, externalUrl: string, textFallback: string): string {
  const directCandidates = [
    item.videoUrl,
    item.video,
    item.youtubeUrl,
    item.embedUrl,
    item.mediaUrl,
  ];
  for (const c of directCandidates) {
    if (typeof c === 'string') {
      const valid = safeHttps(c);
      if (valid) return valid;
    } else if (c && typeof c === 'object') {
      const obj = c as Record<string, unknown>;
      const valid = safeHttps(obj.url || obj.src || obj.embedUrl);
      if (valid) return valid;
    }
  }
  if (externalUrl && looksLikeVideoUrl(externalUrl)) return externalUrl;
  return findFirstVideoUrlInText(textFallback);
}

function extractRawPriceAndCurrency(item: Record<string, unknown>): {
  rawPrice: unknown;
  rawCurrency: unknown;
} {
  const p = item.price ?? item.amount ?? item.priceText ?? item.cost;
  if (p && typeof p === 'object' && !Array.isArray(p)) {
    const obj = p as Record<string, unknown>;
    return {
      rawPrice: obj.value ?? obj.amount ?? obj.price ?? obj.text,
      rawCurrency: obj.currency ?? item.currency,
    };
  }
  return { rawPrice: p, rawCurrency: item.currency };
}

function formatUnknownObjectLines(item: Record<string, unknown>): string {
  const lines: string[] = [];
  for (const [key, val] of Object.entries(item)) {
    if (key.startsWith('#') || /token|secret|password|apikey/i.test(key)) continue;
    if (val === null || val === undefined || val === '') continue;
    if (typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') {
      const cleaned = clamp(String(val), 400);
      if (cleaned) lines.push(`${key}: ${cleaned}`);
    } else if (Array.isArray(val)) {
      const simple = val
        .filter((x) => typeof x === 'string' || typeof x === 'number')
        .slice(0, 6)
        .map((x) => clamp(String(x), 120))
        .join('، ');
      if (simple) lines.push(`${key}: ${simple}`);
    }
    if (lines.length >= 16) break;
  }
  return clamp(lines.join('\n'), 3000);
}

function parseJsonFeed(rawText: string, source: FeedSource): ParsedFeedListing[] {
  const parsed = JSON.parse(rawText) as unknown;

  let items: unknown[] = [];
  if (Array.isArray(parsed)) {
    items = parsed;
  } else if (typeof parsed === 'object' && parsed !== null) {
    const obj = parsed as Record<string, unknown>;
    if (obj.error && typeof obj.error === 'object') {
      const errObj = obj.error as Record<string, unknown>;
      throw new Error(`أرجع المصدر رسالة خطأ: ${String(errObj.message || errObj.type || 'خطأ غير معروف')}`);
    }
    const candidate =
      obj.listings || obj.items || obj.ads || obj.results || obj.data || obj.entries || obj.posts;
    if (Array.isArray(candidate)) {
      items = candidate;
    } else if (candidate && typeof candidate === 'object') {
      const nested = candidate as Record<string, unknown>;
      const nestedArr = nested.items || nested.listings || nested.ads || nested.data || nested.posts;
      if (Array.isArray(nestedArr)) {
        items = nestedArr;
      } else {
        items = [obj];
      }
    } else {
      // Unknown single JSON object — display it directly as a general post
      items = [obj];
    }
  } else {
    // Primitive JSON value — display directly
    const text = clamp(String(parsed ?? ''), 3000);
    if (!text) return [];
    return [
      {
        id: buildListingId(source.id, text.slice(0, 60)),
        feedId: source.id,
        externalId: simpleHash(text),
        sourceName: source.name,
        externalUrl: safeHttps(source.feedUrl),
        title: clamp(source.name, 200),
        description: text,
        category: 'general',
        listingType: 'post',
        city: source.defaultCity.trim() || 'مدن أخرى',
        price: null,
        currency: 'SDG',
        imageUrl: '',
        videoUrl: findFirstVideoUrlInText(text),
        mediaUrls: [],
        status: source.autoPublish ? 'published' : 'draft',
      },
    ];
  }

  const out: ParsedFeedListing[] = [];
  let idx = 0;

  for (const rawItem of items) {
    idx += 1;
    if (rawItem === null || rawItem === undefined) continue;

    if (typeof rawItem !== 'object') {
      const valText = clamp(String(rawItem), 3000);
      if (!valText) continue;
      out.push({
        id: buildListingId(source.id, `${idx}-${valText.slice(0, 40)}`),
        feedId: source.id,
        externalId: `${idx}-${simpleHash(valText)}`,
        sourceName: source.name,
        externalUrl: safeHttps(source.feedUrl),
        title: clamp(valText, 120),
        description: valText,
        category: 'general',
        listingType: 'post',
        city: source.defaultCity.trim() || 'مدن أخرى',
        price: null,
        currency: 'SDG',
        imageUrl: '',
        videoUrl: findFirstVideoUrlInText(valText),
        mediaUrls: [],
        status: source.autoPublish ? 'published' : 'draft',
      });
      continue;
    }

    const item = rawItem as Record<string, unknown>;
    if (item['#error'] === true) continue;

    const meta =
      item.meta && typeof item.meta === 'object'
        ? (item.meta as Record<string, unknown>)
        : {};
    const externalUrl = safeHttps(
      item.url || item.link || item.externalUrl || item.permalink || item.pageUrl || item.href,
    );
    let title = clamp(
      String(
        item.title ||
          item.name ||
          item.headline ||
          item.listingTitle ||
          item.subject ||
          item.pageTitle ||
          item.h1 ||
          meta.title ||
          '',
      ),
      200,
    );
    let description = clamp(
      String(
        item.description ||
          item.summary ||
          item.details ||
          item.body ||
          item.text ||
          item.content ||
          meta.description ||
          '',
      ),
      3000,
    );

    const images = extractImages(item);
    const videoUrl = extractVideoUrl(item, externalUrl, `${description} ${JSON.stringify(item).slice(0, 1000)}`);
    const imageUrl = images[0] || getVideoThumbnail(videoUrl);

    // Fallback for completely unknown JSON schemas — display content directly!
    if (!title) {
      const formatted = formatUnknownObjectLines(item);
      if (!formatted && !imageUrl && !videoUrl) continue;
      if (!description) description = formatted;
      const firstStringVal = Object.entries(item).find(
        ([k, v]) => !k.startsWith('#') && typeof v === 'string' && v.trim().length > 2 && !v.trim().startsWith('http'),
      );
      title = clamp(
        firstStringVal ? String(firstStringVal[1]) : `${source.name} — منشور ${idx}`,
        200,
      );
    }

    const externalIdRaw = String(item.id || item.externalId || item.sku || externalUrl || `${title}-${idx}`);
    const combinedText = `${item.category || ''} ${title} ${description}`;
    const cityRaw = String(
      item.city || item.location || item.region || item.area || item.neighborhood || item.address || '',
    );
    const { rawPrice, rawCurrency } = extractRawPriceAndCurrency(item);
    const { price, currency } = extractPriceAndCurrency(
      rawPrice,
      rawCurrency,
      `${title} ${description}`,
    );

    const category = detectCategory(combinedText, source.defaultCategory || 'general');
    const listingType = detectListingType(
      `${item.type || item.listingType || ''} ${title} ${description}`,
      source.defaultType,
      category,
      price !== null && price > 0,
    );

    out.push({
      id: buildListingId(source.id, externalIdRaw),
      feedId: source.id,
      externalId: clamp(externalIdRaw, 128),
      sourceName: source.name,
      externalUrl,
      title,
      description,
      category,
      listingType,
      city: detectCity(`${cityRaw} ${title} ${description}`, source.defaultCity),
      price,
      currency,
      imageUrl,
      videoUrl,
      mediaUrls: images,
      status: source.autoPublish ? 'published' : 'draft',
    });
  }

  return out;
}

function parseXmlFeed(rawText: string, source: FeedSource): ParsedFeedListing[] {
  const parser = new DOMParser();
  const doc = parser.parseFromString(rawText, 'application/xml');
  if (doc.querySelector('parsererror')) {
    return parseUnknownTextOrHtmlFeed(rawText, source);
  }

  const nodes = Array.from(doc.querySelectorAll('item, entry'));
  if (nodes.length === 0) {
    // Unknown XML shape — display readable text directly as a general post
    const plain = clamp(doc.documentElement?.textContent || '', 3000);
    if (!plain) return [];
    return [
      {
        id: buildListingId(source.id, source.feedUrl || plain.slice(0, 50)),
        feedId: source.id,
        externalId: simpleHash(plain),
        sourceName: source.name,
        externalUrl: safeHttps(source.feedUrl),
        title: clamp(source.name, 200),
        description: plain,
        category: 'general',
        listingType: 'post',
        city: source.defaultCity.trim() || 'مدن أخرى',
        price: null,
        currency: 'SDG',
        imageUrl: '',
        videoUrl: findFirstVideoUrlInText(plain),
        mediaUrls: [],
        status: source.autoPublish ? 'published' : 'draft',
      },
    ];
  }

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
    const ytVideoId = (
      node.getElementsByTagName('yt:videoId')[0]?.textContent ||
      node.querySelector('videoId')?.textContent ||
      ''
    ).trim();
    const guid = (node.querySelector('guid, id')?.textContent || externalUrl || title).trim();

    const enclosure = node.querySelector('enclosure[url]');
    const encType = (enclosure?.getAttribute('type') || '').toLowerCase();
    const encUrl = safeHttps(enclosure?.getAttribute('url') || '');
    const mediaThumb = node.querySelector('thumbnail[url], content[url]');
    const rawImg =
      (!encType.startsWith('video/') ? encUrl : '') ||
      mediaThumb?.getAttribute('url') ||
      '';

    let videoUrl = '';
    if (ytVideoId && /^[a-zA-Z0-9_-]{11}$/.test(ytVideoId)) {
      videoUrl = `https://www.youtube.com/watch?v=${ytVideoId}`;
    } else if (encType.startsWith('video/') && encUrl) {
      videoUrl = encUrl;
    } else if (externalUrl && looksLikeVideoUrl(externalUrl)) {
      videoUrl = externalUrl;
    } else {
      videoUrl = findFirstVideoUrlInText(`${description} ${rawText.slice(0, 100)}`);
    }

    const imageUrl = safeHttps(rawImg) || getVideoThumbnail(videoUrl);

    const catText = Array.from(node.querySelectorAll('category'))
      .map((el) => el.textContent || el.getAttribute('term') || '')
      .join(' ');

    const combinedText = `${catText} ${title} ${description}`;
    const { price, currency } = extractPriceAndCurrency(null, '', combinedText);
    const category = detectCategory(combinedText, source.defaultCategory || 'general');
    const listingType = detectListingType(
      combinedText,
      source.defaultType,
      category,
      price !== null && price > 0,
    );

    out.push({
      id: buildListingId(source.id, guid),
      feedId: source.id,
      externalId: clamp(guid, 128),
      sourceName: source.name,
      externalUrl,
      title,
      description,
      category,
      listingType,
      city: detectCity(combinedText, source.defaultCity),
      price,
      currency,
      imageUrl,
      videoUrl,
      mediaUrls: imageUrl ? [imageUrl] : [],
      status: source.autoPublish ? 'published' : 'draft',
    });
  }
  return out;
}

function parseUnknownTextOrHtmlFeed(rawText: string, source: FeedSource): ParsedFeedListing[] {
  const parser = new DOMParser();
  const doc = parser.parseFromString(rawText, 'text/html');
  doc.querySelectorAll('script, style, noscript, svg').forEach((el) => el.remove());

  const ogTitle = doc.querySelector('meta[property="og:title"]')?.getAttribute('content') || '';
  const ogDesc =
    doc.querySelector('meta[property="og:description"], meta[name="description"]')?.getAttribute('content') || '';
  const ogImage = safeHttps(doc.querySelector('meta[property="og:image"]')?.getAttribute('content') || '');
  const ogVideo = safeHttps(doc.querySelector('meta[property="og:video"], meta[property="og:video:url"]')?.getAttribute('content') || '');
  const iframeSrc = safeHttps(doc.querySelector('iframe[src]')?.getAttribute('src') || '');

  const bodyText = clamp(doc.body?.textContent || rawText, 3000);
  const title = clamp(
    ogTitle || doc.querySelector('title')?.textContent || doc.querySelector('h1')?.textContent || source.name,
    200,
  );
  const description = clamp(ogDesc || bodyText, 3000);
  if (!title && !description) return [];

  const videoUrl =
    (ogVideo && looksLikeVideoUrl(ogVideo) ? ogVideo : '') ||
    (iframeSrc && looksLikeVideoUrl(iframeSrc) ? iframeSrc : '') ||
    (looksLikeVideoUrl(source.feedUrl) ? safeHttps(source.feedUrl) : '') ||
    findFirstVideoUrlInText(rawText);
  const imageUrl = ogImage || getVideoThumbnail(videoUrl);

  return [
    {
      id: buildListingId(source.id, source.feedUrl || title),
      feedId: source.id,
      externalId: simpleHash(`${source.feedUrl}-${title}`),
      sourceName: source.name,
      externalUrl: safeHttps(source.feedUrl),
      title,
      description,
      category: 'general',
      listingType: 'post',
      city: detectCity(`${title} ${description}`, source.defaultCity),
      price: null,
      currency: 'SDG',
      imageUrl,
      videoUrl,
      mediaUrls: imageUrl ? [imageUrl] : [],
      status: source.autoPublish ? 'published' : 'draft',
    },
  ];
}

export function parseOfficialFeedContent(
  rawText: string,
  source: FeedSource,
): ParsedFeedListing[] {
  const trimmed = rawText.trim();
  if (!trimmed) return [];

  if (source.format === 'json' || trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      return parseJsonFeed(trimmed, source);
    } catch (err) {
      if (source.format === 'json') throw err;
      return parseUnknownTextOrHtmlFeed(trimmed, source);
    }
  }
  if (source.format === 'rss' || trimmed.startsWith('<?xml') || trimmed.startsWith('<rss') || trimmed.startsWith('<feed')) {
    return parseXmlFeed(trimmed, source);
  }
  // Fallback for ANY unknown link/content format (plain text, HTML, etc.)
  return parseUnknownTextOrHtmlFeed(trimmed, source);
}

export async function fetchAndParseFeed(source: FeedSource): Promise<ParsedFeedListing[]> {
  const cleanUrl = (source.feedUrl || '').trim();
  if (!cleanUrl || !cleanUrl.startsWith('https://')) {
    throw new Error('يجب أن يبدأ رابط التغذية بـ https://');
  }

  // Direct video links (YouTube / Vimeo / TikTok / Facebook / MP4) publish immediately without CORS fetch!
  if (looksLikeVideoUrl(cleanUrl)) {
    const thumb = getVideoThumbnail(cleanUrl);
    return [
      {
        id: buildListingId(source.id, cleanUrl),
        feedId: source.id,
        externalId: simpleHash(cleanUrl),
        sourceName: source.name,
        externalUrl: cleanUrl,
        title: clamp(source.name, 200),
        description: '',
        category: source.defaultCategory || 'general',
        listingType: 'post',
        city: source.defaultCity.trim() || 'مدن أخرى',
        price: null,
        currency: 'SDG',
        imageUrl: thumb,
        videoUrl: cleanUrl,
        mediaUrls: thumb ? [thumb] : [],
        status: source.autoPublish ? 'published' : 'draft',
      },
    ];
  }

  let res: Response;
  try {
    res = await fetch(cleanUrl);
  } catch {
    throw new Error(
      'تعذر جلب الرابط مباشرة من المتصفح (قد يمنع المصدر المشاركة الخارجية CORS). يمكنك لصق المحتوى أو رفعه مباشرة أو نشره كمنشور أو فيديو.',
    );
  }
  if (!res.ok) {
    if (res.status === 401 || res.status === 403) {
      throw new Error(
        `رمز الدخول في الرابط غير صالح أو منتهي الصلاحية (${res.status}). انسخ رابط البيانات الكامل وتأكد من صلاحية المفتاح.`,
      );
    }
    if (res.status === 404) {
      throw new Error(
        'الرابط أو مجموعة البيانات غير موجودة (404). تحقق من مسار الرابط.',
      );
    }
    if (res.status === 429) {
      throw new Error('تم تجاوز عدد الطلبات المسموح به مؤقتاً (429). حاول بعد قليل.');
    }
    throw new Error(`أرجع المصدر خطأ برقم ${res.status}. تحقق من الرابط أو صلاحية الوصول.`);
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
        videoUrl: '',
        url: 'https://example.com/listing/101',
      },
    ],
  },
  null,
  2,
);
