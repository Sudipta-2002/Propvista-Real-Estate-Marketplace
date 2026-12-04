import { Link } from 'react-router-dom';
import { MapPin, BedDouble, Bath, Maximize2, Star, ArrowUpRight, UserCheck } from 'lucide-react';
import { formatPrice, getRoleBadgeClass } from '../utils/formatters';

export default function PropertyCard({ property }) {
  const coverImage =
    property.images?.[0] ||
    'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1000&q=80';

  return (
    <Link
      to={`/properties/${property._id}`}
      className="group bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm card-hover flex flex-col"
    >
      {/* Image Container */}
      <div className="relative h-56 overflow-hidden bg-slate-100">
        <img
          src={coverImage}
          alt={property.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/55 via-transparent to-transparent" />

        {/* Top Badges */}
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <span
            className={`px-2.5 py-1 rounded-lg text-xs font-bold shadow-sm ${
              property.listingType === 'Sale'
                ? 'bg-indigo-600 text-white'
                : 'bg-emerald-600 text-white'
            }`}
          >
            For {property.listingType}
          </span>
          <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-white/95 text-slate-800 shadow-sm">
            {property.category} • {property.propertyType}
          </span>
        </div>

        {/* Rating Badge */}
        {property.reviewCount > 0 && (
          <div className="absolute top-3 right-3 bg-white/95 backdrop-blur px-2 py-1 rounded-lg flex items-center gap-1 shadow-sm">
            <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
            <span className="text-xs font-bold text-slate-800">{property.averageRating}</span>
            <span className="text-[11px] text-slate-500">({property.reviewCount})</span>
          </div>
        )}

        {/* Bottom Price */}
        <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between">
          <div className="text-white">
            <p className="text-xl font-extrabold tracking-tight drop-shadow">
              {formatPrice(property.price, property.listingType)}
            </p>
          </div>
          <span className="w-8 h-8 rounded-full bg-white/95 text-indigo-600 flex items-center justify-center shadow group-hover:bg-indigo-600 group-hover:text-white transition-colors">
            <ArrowUpRight className="w-4 h-4" />
          </span>
        </div>
      </div>

      {/* Body */}
      <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
        <div>
          <h3 className="text-base font-bold text-slate-900 line-clamp-1 group-hover:text-indigo-600 transition-colors">
            {property.title}
          </h3>
          <p className="mt-1 flex items-center gap-1 text-xs font-medium text-slate-500">
            <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
            <span className="truncate">
              {property.location?.area}, {property.location?.city}
            </span>
          </p>
        </div>

        {/* Specs Row */}
        <div className="flex items-center gap-3 pt-2 border-t border-slate-100 text-xs font-semibold text-slate-600">
          {property.bedrooms > 0 && (
            <span className="flex items-center gap-1">
              <BedDouble className="w-3.5 h-3.5 text-indigo-500" />
              {property.bedrooms} Beds
            </span>
          )}
          {property.bathrooms > 0 && (
            <span className="flex items-center gap-1">
              <Bath className="w-3.5 h-3.5 text-sky-500" />
              {property.bathrooms} Baths
            </span>
          )}
          {property.areaSqFt > 0 && (
            <span className="flex items-center gap-1">
              <Maximize2 className="w-3.5 h-3.5 text-emerald-500" />
              {property.areaSqFt} sq.ft
            </span>
          )}
        </div>

        {/* Seller Info */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
          <div className="flex items-center gap-1.5 min-w-0">
            <UserCheck className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="text-xs font-medium text-slate-600 truncate">
              {property.sellerId?.companyName || property.sellerId?.name || 'Verified Seller'}
            </span>
          </div>
          <span
            className={`px-2 py-0.5 rounded-md text-[10px] font-bold border shrink-0 ${getRoleBadgeClass(
              property.sellerType
            )}`}
          >
            {property.sellerType}
          </span>
        </div>
      </div>
    </Link>
  );
}
