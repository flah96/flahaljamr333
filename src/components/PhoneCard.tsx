import { Link } from 'react-router-dom';
import { Check, Scale } from 'lucide-react';
import { useCatalog } from '../context/CatalogContext';
import { useCompare } from '../context/CompareContext';
import { FALLBACK_PHONE_IMAGE, USAGE_LABELS } from '../lib/constants';
import { computePhoneSdgPrice, formatSdg } from '../lib/format';
import type { Phone } from '../types';
import { SmartImage } from './SmartImage';

interface PhoneCardProps {
  phone: Phone;
  className?: string;
}

export function PhoneCard({ phone, className = '' }: PhoneCardProps) {
  const { settings, getBrandById } = useCatalog();
  const { isInCompare, toggleCompare } = useCompare();

  const brand = getBrandById(phone.brandId);
  const sdgPrice = computePhoneSdgPrice(phone, settings.exchangeRate);
  const compared = isInCompare(phone.id);
  const primaryImage = phone.images[0] || FALLBACK_PHONE_IMAGE;

  return (
    <article
      className={`card-flat-hover p-3.5 sm:p-4 flex flex-col gap-3 ${className}`}
    >
      <Link
        to={`/phones/${phone.slug}`}
        className="block bg-[#F4F6F9] border border-[#E2E8F0] rounded-md overflow-hidden aspect-[4/3]"
        aria-label={`عرض مواصفات ${phone.name}`}
      >
        <SmartImage
          src={primaryImage}
          alt={phone.imageAlt || phone.name}
          fallbackSrc={FALLBACK_PHONE_IMAGE}
          className="w-full h-full"
          objectFit="cover"
        />
      </Link>

      <div className="flex flex-col gap-1.5 flex-1">
        <div className="text-xs text-[#5B6B7F] flex items-center gap-1.5 flex-wrap">
          <span className="font-medium text-[#0B3B60]">{brand?.nameAr || brand?.name || 'غير محدد'}</span>
          {phone.usageTags[0] ? (
            <>
              <span aria-hidden="true">·</span>
              <span>{USAGE_LABELS[phone.usageTags[0]]}</span>
            </>
          ) : null}
          {phone.releaseYear ? (
            <>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{phone.releaseYear}</span>
            </>
          ) : null}
        </div>

        <Link to={`/phones/${phone.slug}`} className="group">
          <h3 className="text-base font-bold text-[#1E293B] group-hover:text-[#0B3B60] font-latin leading-snug line-clamp-2">
            {phone.name}
          </h3>
        </Link>

        <div className="mt-auto pt-3 flex items-center justify-between gap-2 border-t border-[#E2E8F0]">
          <div className="flex flex-col">
            <span className="text-[11px] text-[#5B6B7F]">السعر التقريبي</span>
            <span className="text-sm font-bold text-[#0B3B60] tabular-nums">
              {formatSdg(sdgPrice)}
            </span>
          </div>

          <button
            type="button"
            onClick={() => toggleCompare(phone.id)}
            aria-pressed={compared}
            aria-label={compared ? `إزالة ${phone.name} من المقارنة` : `إضافة ${phone.name} للمقارنة`}
            className={`min-h-[36px] px-3 py-1.5 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap ${
              compared ? 'btn-primary' : 'btn-outline'
            }`}
          >
            {compared ? <Check className="w-3.5 h-3.5" /> : <Scale className="w-3.5 h-3.5" />}
            <span>{compared ? 'بالمقارنة' : 'قارن'}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
