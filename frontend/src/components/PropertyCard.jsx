import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, BedDouble, Bath, Maximize2, Star, ArrowRight, UserCheck, ArrowLeftRight, Check } from 'lucide-react';
import { formatPrice, getPropertySellerLabel, getRoleBadgeClass, optimizeImageUrl } from '../utils/formatters';
import { useCompare } from '../context/CompareContext';
import api from '../api/axios';
import { prefetchPropertyDetail } from '../utils/dataCache';

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=600&fm=webp&q=70';

export default function PropertyCard({ property, index = 2 }) {
  const { isSelected, toggleCompare } = useCompare();
  const selected = isSelected(property._id);
  const images = property.images?.length ? property.images : [FALLBACK_IMAGE];
  const hasMultiple = images.length > 1;
  const [slideIndex, setSlideIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const pricePerSqFt =
    Number(property.price) > 0 && Number(property.areaSqFt) > 0
      ? Math.round(Number(property.price) / Number(property.areaSqFt))
      : null;

  useEffect(() => {
    if (!hasMultiple || paused) return undefined;
    const timer = setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % images.length);
    }, 3000);
    return () => clearInterval(timer);
  }, [hasMultiple, paused, images.length]);

  const handleCardClick = () => {
    if (window.location.pathname === '/') {
      sessionStorage.setItem('home_scroll_y', String(window.scrollY));
      sessionStorage.setItem('home_should_restore', '1');
    }
  };

  return (
    <Link
      to={`/properties/${property._id}`}
      onClick={handleCardClick}
      onMouseEnter={() => {
        setPaused(true);
        prefetchPropertyDetail(api, property._id);
      }}
      onFocus={() => prefetchPropertyDetail(api, property._id)}
      onMouseLeave={() => setPaused(false)}
      className="group bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col"
    >
      {/* Auto-Sliding Image Container (Compact height on mobile, 16:10 on sm+) */}
      <div className="relative h-40 sm:h-auto sm:aspect-[16/10] w-full overflow-hidden bg-slate-100">
        <div
          className="flex h-full w-full transition-transform duration-700 ease-in-out"
          style={{ transform: `translateX(-${slideIndex * 100}%)` }}
        >
          {images.map((imgUrl, idx) => (
            <img
              key={idx}
              src={optimizeImageUrl(imgUrl)}
              alt={`${property.title} photo ${idx + 1}`}
              loading={idx === 0 && index < 2 ? 'eager' : 'lazy'}
              decoding="async"
              className="w-full h-full object-cover shrink-0 grow-0 basis-full group-hover:scale-105 transition-transform duration-500"
            />
          ))}
        </div>

        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-slate-900/10 to-transparent pointer-events-none" />

        {/* Top-Left Listing Type Badge */}
        <div className="absolute top-2.5 sm:top-3 left-2.5 sm:left-3 flex items-center gap-1.5">
          <span
            className={`px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-lg text-[10px] sm:text-[11px] font-bold tracking-wide shadow-sm ${
              property.listingType === 'Sale'
                ? 'bg-slate-950 text-amber-300 border border-slate-700/70'
                : 'bg-teal-700 text-white'
            }`}
          >
            For {property.listingType}
          </span>
          <span className="px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-lg text-[10px] sm:text-[11px] font-semibold bg-white/95 text-slate-800 shadow-sm">
            {property.propertyType}
          </span>
        </div>

        {/* Top-Right Seller Role Badge */}
        <div className="absolute top-2.5 sm:top-3 right-2.5 sm:right-3">
          {property.sellerId?.role === 'Channel Partner' ||
          property.sellerType === 'Channel Partner' ? (
            <span className="px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-lg text-[10px] font-bold border shadow-sm backdrop-blur-sm bg-amber-50 text-amber-800 border-amber-200">
              Channel Partner
              {property.sellerId?.partnerCode ? ` • ${property.sellerId.partnerCode}` : ''}
            </span>
          ) : (
            <span
              className={`px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-lg text-[10px] font-bold border shadow-sm backdrop-blur-sm ${getRoleBadgeClass(
                getPropertySellerLabel(property)
              )}`}
            >
              {getPropertySellerLabel(property)}
            </span>
          )}
        </div>

        {/* Slide Indicator Dots (only when >1 image) */}
        {hasMultiple && (
          <div className="absolute bottom-9 sm:bottom-11 left-1/2 -translate-x-1/2 flex items-center z-10 bg-slate-950/40 backdrop-blur-sm px-1 rounded-full">
            {images.map((_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`View slide ${idx + 1}`}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setSlideIndex(idx);
                }}
                className="group/dot p-2 min-w-[24px] min-h-[24px] flex items-center justify-center"
              >
                <span
                  className={`h-1.5 rounded-full transition-all ${
                    slideIndex === idx
                      ? 'w-4 bg-white'
                      : 'w-1.5 bg-white/55 group-hover/dot:bg-white/80'
                  }`}
                />
              </button>
            ))}
          </div>
        )}

        {/* Bottom Price + Star Rating */}
        <div className="absolute bottom-2.5 sm:bottom-3 left-2.5 sm:left-3 right-2.5 sm:right-3 flex items-end justify-between gap-2 pointer-events-none">
          <div className="flex items-baseline gap-1.5 sm:gap-2">
            <p className="font-heading text-lg sm:text-xl font-extrabold text-white tracking-tight drop-shadow">
              {formatPrice(property.price, property.listingType)}
            </p>
            {pricePerSqFt && (
              <span className="text-[10px] sm:text-[11px] font-semibold text-slate-200 bg-slate-950/55 backdrop-blur-sm px-1.5 sm:px-2 py-0.5 rounded-md">
                ₹{pricePerSqFt.toLocaleString('en-IN')}/sq.ft
              </span>
            )}
          </div>
          {property.reviewCount > 0 && (
            <div className="bg-white/95 backdrop-blur px-2 py-0.5 rounded-lg flex items-center gap-1 shadow-sm">
              <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
              <span className="text-xs font-bold text-slate-900">{property.averageRating}</span>
              <span className="text-[11px] text-slate-500">({property.reviewCount})</span>
            </div>
          )}
        </div>
      </div>

      {/* Card Body */}
      <div className="p-3 sm:p-5 flex-1 flex flex-col justify-between space-y-2 sm:space-y-3.5">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-teal-700">
              {property.category}
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                toggleCompare(property);
              }}
              aria-label={selected ? 'Remove from compare' : 'Select for compare'}
              className={`inline-flex items-center gap-1 px-3 py-1.5 min-h-[28px] rounded-lg text-[10px] sm:text-[11px] font-bold border transition-all ${
                selected
                  ? 'bg-teal-700 text-white border-teal-700 shadow-sm'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-teal-400 hover:text-teal-700 hover:bg-teal-50/70'
              }`}
            >
              {selected ? <Check className="w-3 h-3" /> : <ArrowLeftRight className="w-3 h-3" />}
              {selected ? 'Selected' : 'Compare'}
            </button>
          </div>
          <h3 className="font-heading text-sm sm:text-base font-bold text-slate-900 line-clamp-1 mt-1 group-hover:text-teal-700 transition-colors">
            {property.title}
          </h3>
          <p className="mt-1 sm:mt-1.5 flex items-center gap-1.5 text-[11px] sm:text-xs font-medium text-slate-500">
            <MapPin className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <span className="truncate">
              {property.location?.area}, {property.location?.city}
            </span>
          </p>
        </div>

        {/* Key Specs */}
        <div className="flex flex-wrap items-center gap-x-3 sm:gap-x-4 gap-y-1 pt-2 sm:pt-3 border-t border-slate-100 text-[11px] sm:text-xs font-semibold text-slate-600">
          {property.bedrooms > 0 && (
            <span className="flex items-center gap-1">
              <BedDouble className="w-3.5 h-3.5 text-teal-700" />
              {property.bedrooms} Beds
            </span>
          )}
          {property.bathrooms > 0 && (
            <span className="flex items-center gap-1">
              <Bath className="w-3.5 h-3.5 text-teal-600" />
              {property.bathrooms} Baths
            </span>
          )}
          {property.areaSqFt > 0 && (
            <span className="flex items-center gap-1">
              <Maximize2 className="w-3.5 h-3.5 text-amber-600" />
              <span>{property.areaSqFt} sq.ft</span>
              {pricePerSqFt && (
                <span className="text-[10px] sm:text-[11px] font-medium text-slate-600">
                  (₹{pricePerSqFt.toLocaleString('en-IN')}/sq.ft)
                </span>
              )}
            </span>
          )}
        </div>

        {/* Footer CTA Row */}
        <div className="flex items-center justify-between pt-2 sm:pt-3 border-t border-slate-100">
          <div className="flex items-center gap-1.5 min-w-0">
            <UserCheck className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="text-xs font-medium text-slate-600 truncate">
              {property.sellerId?.companyName || property.sellerId?.name || 'Verified Seller'}
            </span>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-bold text-teal-700 group-hover:text-teal-800 shrink-0">
            View Details
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </span>
        </div>
      </div>
    </Link>
  );
}
