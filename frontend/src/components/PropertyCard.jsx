import { Link } from 'react-router-dom';
import { MapPin, BedDouble, Bath, Maximize2, Star, ArrowRight, UserCheck } from 'lucide-react';
import { formatPrice, getRoleBadgeClass } from '../utils/formatters';

export default function PropertyCard({ property }) {
  const coverImage =
    property.images?.[0] ||
    'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1000&q=80';

  return (
    <Link
      to={`/properties/${property._id}`}
      className="group bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col"
    >
      {/* 16:10 Image Container */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
        <img
          src={coverImage}
          alt={property.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-slate-900/10 to-transparent" />

        {/* Top-Left Listing Type Badge */}
        <div className="absolute top-3 left-3 flex items-center gap-1.5">
          <span
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold tracking-wide shadow-sm ${
              property.listingType === 'Sale'
                ? 'bg-[#1E1B4B] text-white'
                : 'bg-emerald-600 text-white'
            }`}
          >
            For {property.listingType}
          </span>
          <span className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white/95 text-slate-800 shadow-sm">
            {property.propertyType}
          </span>
        </div>

        {/* Top-Right Seller Role Badge */}
        <div className="absolute top-3 right-3">
          <span
            className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border shadow-sm backdrop-blur-sm ${getRoleBadgeClass(
              property.sellerType
            )}`}
          >
            {property.sellerType}
          </span>
        </div>

        {/* Bottom Price + Star Rating */}
        <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2">
          <p className="font-heading text-xl font-extrabold text-white tracking-tight drop-shadow">
            {formatPrice(property.price, property.listingType)}
          </p>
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
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between space-y-3.5">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600">
            {property.category}
          </span>
          <h3 className="font-heading text-base font-bold text-slate-900 line-clamp-1 mt-0.5 group-hover:text-indigo-600 transition-colors">
            {property.title}
          </h3>
          <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <MapPin className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <span className="truncate">
              {property.location?.area}, {property.location?.city}
            </span>
          </p>
        </div>

        {/* Key Specs */}
        <div className="flex items-center gap-4 pt-3 border-t border-slate-100 text-xs font-semibold text-slate-600">
          {property.bedrooms > 0 && (
            <span className="flex items-center gap-1.5">
              <BedDouble className="w-3.5 h-3.5 text-indigo-600" />
              {property.bedrooms} Beds
            </span>
          )}
          {property.bathrooms > 0 && (
            <span className="flex items-center gap-1.5">
              <Bath className="w-3.5 h-3.5 text-indigo-500" />
              {property.bathrooms} Baths
            </span>
          )}
          {property.areaSqFt > 0 && (
            <span className="flex items-center gap-1.5">
              <Maximize2 className="w-3.5 h-3.5 text-emerald-600" />
              {property.areaSqFt} sq.ft
            </span>
          )}
        </div>

        {/* Footer CTA Row */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-100">
          <div className="flex items-center gap-1.5 min-w-0">
            <UserCheck className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="text-xs font-medium text-slate-600 truncate">
              {property.sellerId?.companyName || property.sellerId?.name || 'Verified Seller'}
            </span>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 group-hover:text-indigo-700 shrink-0">
            View Details
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </span>
        </div>
      </div>
    </Link>
  );
}
