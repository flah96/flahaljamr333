import type { PhoneSpecs } from '../types';

export interface WikiSearchCandidate {
  pageid: number;
  title: string;
  snippet: string;
}

export interface FetchedPhoneData {
  sourceTitle: string;
  sourceUrl: string;
  modelCode: string;
  releaseYear: number | null;
  imageUrl: string;
  summary: string;
  specs: Partial<PhoneSpecs>;
}

export interface FetchedExchangeRate {
  rate: number;
  updatedUtc: string;
  provider: string;
}

export interface FetchedBrandData {
  logoUrl: string;
  description: string;
  sourceTitle: string;
}

export interface FetchedAppCandidate {
  name: string;
  category: string;
  description: string;
  iconUrl: string;
  officialUrl: string;
}

function clamp(text: string, maxLen: number): string {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  return cleaned.length > maxLen ? `${cleaned.slice(0, maxLen - 1).trim()}…` : cleaned;
}

function safeHttpsUrl(url: unknown): string {
  if (typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed.startsWith('https://') || trimmed.length > 500) return '';
  return trimmed;
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&#039;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanWikiValue(raw: string): string {
  let s = raw;
  // Remove HTML comments and <ref>...</ref>
  s = s.replace(/<!--[\s\S]*?-->/g, ' ');
  s = s.replace(/<ref[^>]*\/>/gi, ' ');
  s = s.replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, ' ');
  // Line breaks to separators
  s = s.replace(/<br\s*\/?>/gi, ' | ');
  // Common Wikipedia templates
  s = s.replace(/\{\{(?:nbsp|Nbsp)\}\}/g, ' ');
  s = s.replace(/\{\{Resx\|(\d+)\|(\d+)(?:\|[^}]*)?\}\}/gi, '$1×$2');
  s = s.replace(/\{\{convert\|([^|]+)\|([^|]+)(?:\|[^}]*)?\}\}/gi, '$1 $2');
  s = s.replace(/\{\{(?:Start date(?: and age)?|release date(?: and age)?)\|(\d{4})(?:\|(\d{1,2}))?(?:\|(\d{1,2}))?[^}]*\}\}/gi, '$1');
  s = s.replace(/\{\{ubl\|([^}]+)\}\}/gi, '$1');
  s = s.replace(/\{\{plainlist\|([^}]+)\}\}/gi, '$1');
  s = s.replace(/\{\{flatlist\|([^}]+)\}\}/gi, '$1');
  s = s.replace(/\{\{hlist\|([^}]+)\}\}/gi, '$1');
  s = s.replace(/\{\{small\|([^}]+)\}\}/gi, '$1');
  // Unwrap remaining simple templates iteratively
  for (let i = 0; i < 3; i += 1) {
    s = s.replace(/\{\{[^{}]*\}\}/g, ' ');
  }
  // Wikilinks [[Target|Label]] -> Label, [[Target]] -> Target
  s = s.replace(/\[\[[^\]|]+\|([^\]]+)\]\]/g, '$1');
  s = s.replace(/\[\[([^\]]+)\]\]/g, '$1');
  // Remove bold/italic wiki markup & bullet markers
  s = s.replace(/'''?/g, '');
  s = s.replace(/^\s*[*•]+\s*/gm, '');
  s = s.replace(/\s*\*\s*/g, ' | ');
  // Remove remaining HTML tags
  s = s.replace(/<[^>]+>/g, ' ');
  // Normalize separators
  s = s.replace(/&nbsp;/gi, ' ');
  s = s.replace(/\s*\|\s*/g, ' / ');
  s = s.replace(/(?:\s*\/\s*){2,}/g, ' / ');
  s = s.replace(/\s+/g, ' ').trim();
  s = s.replace(/^[\/\s,;:-]+|[\/\s,;:-]+$/g, '');
  return s;
}

function extractInfoboxFields(wikitext: string): Record<string, string> {
  const startMatch = wikitext.match(/\{\{\s*Infobox\s+(?:mobile phone|smartphone|information appliance)/i);
  if (!startMatch || startMatch.index === undefined) return {};

  let depth = 0;
  let endIndex = wikitext.length;
  for (let i = startMatch.index; i < wikitext.length - 1; i += 1) {
    const pair = wikitext.slice(i, i + 2);
    if (pair === '{{') {
      depth += 1;
      i += 1;
    } else if (pair === '}}') {
      depth -= 1;
      i += 1;
      if (depth === 0) {
        endIndex = i - 1;
        break;
      }
    }
  }

  const block = wikitext.slice(startMatch.index, endIndex);
  const fields: Record<string, string> = {};
  const lines = block.split(/\r?\n/);
  let currentKey = '';
  let currentVal: string[] = [];

  const flush = () => {
    if (currentKey) {
      const cleaned = cleanWikiValue(currentVal.join(' '));
      if (cleaned) fields[currentKey] = cleaned;
    }
  };

  for (const line of lines.slice(1)) {
    const m = line.match(/^\s*\|\s*([a-zA-Z0-9_]+)\s*=\s*(.*)$/);
    if (m) {
      flush();
      currentKey = m[1].toLowerCase();
      currentVal = [m[2]];
    } else if (currentKey) {
      currentVal.push(line);
    }
  }
  flush();
  return fields;
}

function extractYear(raw: string): number | null {
  const m = raw.match(/\b(201[5-9]|202[0-9]|203[0-9])\b/);
  return m ? Number(m[1]) : null;
}

export function isConfidentPhoneMatch(requestedName: string, wikiTitle: string): boolean {
  const reqNorm = requestedName.toLowerCase().replace(/[^a-z0-9+]+/g, ' ').trim();
  const titleNorm = wikiTitle.toLowerCase().replace(/[^a-z0-9+]+/g, ' ').trim();
  const reqTokens = reqNorm.split(' ').filter((t) => t.length >= 2 || /\d/.test(t));
  const titleTokens = new Set(titleNorm.split(' '));

  // Every numeric/model token (like s25, a56, 14, 200, x9c, 70) MUST appear in the title
  const modelTokens = reqTokens.filter((t) => /\d/.test(t));
  if (modelTokens.length > 0 && !modelTokens.every((t) => titleTokens.has(t) || titleNorm.includes(t))) {
    return false;
  }

  // Require matching variant words if present
  for (const variant of ['ultra', 'pro', 'plus', 'lite', 'mini', 'max', 'fold', 'flip', 'fe']) {
    if (reqTokens.includes(variant) && !titleTokens.has(variant)) {
      return false;
    }
  }

  const hits = reqTokens.filter((t) => titleNorm.includes(t)).length;
  return hits >= Math.max(2, Math.ceil(reqTokens.length * 0.7));
}

export async function searchWikipediaPhones(query: string): Promise<WikiSearchCandidate[]> {
  const q = query.trim();
  if (!q) return [];
  const url =
    `https://en.wikipedia.org/w/api.php?action=query&list=search&srlimit=5` +
    `&srsearch=${encodeURIComponent(q)}&format=json&origin=*`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('تعذر الاتصال بخدمة البحث المجانية.');
  const data = (await res.json()) as {
    query?: { search?: { pageid: number; title: string; snippet?: string }[] };
  };
  return (data.query?.search || []).map((item) => ({
    pageid: item.pageid,
    title: item.title,
    snippet: stripHtml(item.snippet || ''),
  }));
}

async function fetchArabicWikiSummaryFromEnTitle(enTitle: string): Promise<string> {
  try {
    const langUrl =
      `https://en.wikipedia.org/w/api.php?action=query&prop=langlinks&lllang=ar` +
      `&titles=${encodeURIComponent(enTitle)}&format=json&formatversion=2&origin=*`;
    const res = await fetch(langUrl);
    if (!res.ok) return '';
    const data = (await res.json()) as {
      query?: { pages?: { langlinks?: { title: string }[] }[] };
    };
    const arTitle = data.query?.pages?.[0]?.langlinks?.[0]?.title;
    if (!arTitle) return '';
    const sumRes = await fetch(
      `https://ar.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(arTitle)}`,
    );
    if (!sumRes.ok) return '';
    const sumData = (await sumRes.json()) as { extract?: string };
    return sumData.extract ? clamp(sumData.extract, 600) : '';
  } catch {
    return '';
  }
}

export async function fetchPhoneSpecsFromWikipedia(title: string): Promise<FetchedPhoneData> {
  const url =
    `https://en.wikipedia.org/w/api.php?action=query&prop=revisions|pageimages` +
    `&rvprop=content&rvslots=main&rvsection=0&piprop=thumbnail&pithumbsize=900` +
    `&titles=${encodeURIComponent(title)}&format=json&formatversion=2&origin=*`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('تعذر جلب مواصفات الهاتف من ويكيبيديا.');

  const data = (await res.json()) as {
    query?: {
      pages?: {
        title: string;
        thumbnail?: { source?: string };
        revisions?: { slots?: { main?: { content?: string } } }[];
      }[];
    };
  };

  const page = data.query?.pages?.[0];
  const wikitext = page?.revisions?.[0]?.slots?.main?.content || '';
  if (!page || !wikitext) {
    throw new Error('لم يتم العثور على محتوى لهذا الهاتف.');
  }

  const f = extractInfoboxFields(wikitext);
  const ramVal = [f.memory, f.ram].filter(Boolean).join(' / ');
  const procVal = [f.soc, f.chipset, f.cpu].filter(Boolean).join(' — ');
  const rearCamVal = [f.rear_camera, f.camera, f.main_camera].filter(Boolean).join(' / ');
  const frontCamVal = [f.front_camera, f.selfie_camera].filter(Boolean).join(' / ');
  const connVal = [f.connectivity, f.sim, f.wlan, f.bluetooth].filter(Boolean).join(' / ');
  const protVal = [f.water_resistance, f.protection, f.durability].filter(Boolean).join(' / ');

  const specs: Partial<PhoneSpecs> = {
    ...(f.display ? { display: clamp(f.display, 240) } : {}),
    ...(procVal ? { processor: clamp(procVal, 240) } : {}),
    ...(ramVal ? { ram: clamp(ramVal, 160) } : {}),
    ...(f.storage ? { storage: clamp(f.storage, 160) } : {}),
    ...(rearCamVal ? { rearCamera: clamp(rearCamVal, 240) } : {}),
    ...(frontCamVal ? { frontCamera: clamp(frontCamVal, 240) } : {}),
    ...(f.battery ? { battery: clamp(f.battery, 200) } : {}),
    ...(f.charging ? { charging: clamp(f.charging, 200) } : {}),
    ...(f.os ? { os: clamp(f.os, 160) } : {}),
    ...(f.networks ? { network: clamp(f.networks, 160) } : {}),
    ...(f.weight ? { weight: clamp(f.weight, 120) } : {}),
    ...(f.dimensions ? { dimensions: clamp(f.dimensions, 160) } : {}),
    ...(protVal ? { protection: clamp(protVal, 160) } : {}),
    ...(f.sound ? { audio: clamp(f.sound, 160) } : {}),
    ...(connVal ? { connectivity: clamp(connVal, 240) } : {}),
  };

  const arSummary = await fetchArabicWikiSummaryFromEnTitle(page.title);

  return {
    sourceTitle: page.title,
    sourceUrl: `https://en.wikipedia.org/wiki/${encodeURIComponent(page.title.replace(/ /g, '_'))}`,
    modelCode: clamp(f.model_number || '', 80),
    releaseYear: extractYear(f.released || f.first_released || wikitext.slice(0, 400)),
    imageUrl: safeHttpsUrl(page.thumbnail?.source),
    summary: arSummary,
    specs,
  };
}

export async function fetchUsdToSdgRate(): Promise<FetchedExchangeRate> {
  const res = await fetch('https://open.er-api.com/v6/latest/USD');
  if (!res.ok) {
    throw new Error('تعذر جلب سعر الصرف العالمي حالياً. حاول لاحقاً أو أدخله يدوياً.');
  }
  const data = (await res.json()) as {
    result?: string;
    time_last_update_utc?: string;
    rates?: Record<string, number>;
  };
  const sdg = data.rates?.SDG;
  if (data.result !== 'success' || typeof sdg !== 'number' || !Number.isFinite(sdg) || sdg <= 0) {
    throw new Error('لم يُرجع المصدر سعر صرف صالحاً للجنيه السوداني.');
  }
  return {
    rate: Math.round(sdg * 100) / 100,
    updatedUtc: data.time_last_update_utc || '',
    provider: 'ExchangeRate-API',
  };
}

export async function fetchBrandInfoFromWikipedia(brandName: string): Promise<FetchedBrandData> {
  const q = brandName.trim();
  if (!q) throw new Error('أدخل اسم الشركة بالإنجليزية أولاً.');
  const searchRes = await fetch(
    `https://en.wikipedia.org/w/api.php?action=query&list=search&srlimit=1&srsearch=${encodeURIComponent(`${q} electronics OR smartphones`)}&format=json&origin=*`,
  );
  if (!searchRes.ok) throw new Error('تعذر البحث عن الشركة.');
  const searchData = (await searchRes.json()) as {
    query?: { search?: { title: string }[] };
  };
  const enTitle = searchData.query?.search?.[0]?.title || q;

  const infoRes = await fetch(
    `https://en.wikipedia.org/w/api.php?action=query&prop=pageimages&piprop=thumbnail&pithumbsize=500&titles=${encodeURIComponent(enTitle)}&format=json&formatversion=2&origin=*`,
  );
  const infoData = (await infoRes.json()) as {
    query?: { pages?: { title: string; thumbnail?: { source?: string } }[] };
  };
  const page = infoData.query?.pages?.[0];
  const arDesc = await fetchArabicWikiSummaryFromEnTitle(enTitle);

  return {
    sourceTitle: page?.title || enTitle,
    logoUrl: safeHttpsUrl(page?.thumbnail?.source),
    description: clamp(arDesc, 450),
  };
}

export async function searchFreeApps(query: string): Promise<FetchedAppCandidate[]> {
  const q = query.trim();
  if (!q) return [];
  const res = await fetch(
    `https://itunes.apple.com/search?term=${encodeURIComponent(q)}&entity=software&limit=5`,
  );
  if (!res.ok) throw new Error('تعذر البحث عن التطبيقات حالياً.');
  const data = (await res.json()) as {
    results?: {
      trackName?: string;
      primaryGenreName?: string;
      description?: string;
      artworkUrl512?: string;
      artworkUrl100?: string;
      trackViewUrl?: string;
    }[];
  };
  return (data.results || [])
    .filter((item) => Boolean(item.trackName))
    .map((item) => ({
      name: clamp(item.trackName || '', 120),
      category: clamp(item.primaryGenreName || 'أدوات', 80),
      description: clamp((item.description || '').replace(/\n+/g, ' '), 450),
      iconUrl: safeHttpsUrl(item.artworkUrl512 || item.artworkUrl100),
      officialUrl: safeHttpsUrl(item.trackViewUrl),
    }));
}
