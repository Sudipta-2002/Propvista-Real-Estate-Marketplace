import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  Award,
  CheckCircle2,
  MapPin,
  Minus,
  Plus,
  Search,
  ShieldCheck,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { MAX_COMPARE, useCompare } from '../context/CompareContext';
import { fetchHomeProperties, getCached } from '../utils/dataCache';
import { useRealtimeEvent } from '../context/RealtimeContext';
import {
  formatPrice,
  getPropertySellerLabel,
  getRoleBadgeClass,
  getStatusBadgeClass,
  optimizeImageUrl,
} from '../utils/formatters';

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&fm=webp&q=75';

/**
 * Computes price per sq.ft or null when areaSqFt is missing.
 */
const getPricePerSqFt = (prop) => {
  if (!prop?.price || !prop?.areaSqFt || prop.areaSqFt <= 0) return null;
  return Math.round(prop.price / prop.areaSqFt);
};

/**
 * Interactive side-by-side Property Comparison page supporting up to 3 properties and inline property selection.
 */
export default function CompareProperties() {
  const {
    compareList,
    addToCompare,
    replaceAtIndex,
    removeFromCompare,
    clearCompare,
  } = useCompare();

  const cachedCatalog = getCached('properties:list:{}');
  const [catalog, setCatalog] = useState(() => cachedCatalog || []);
  const [loadingCatalog, setLoadingCatalog] = useState(() => !cachedCatalog);
  const [pickerSlotIndex, setPickerSlotIndex] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  const refreshCatalog = async () => {
    try {
      const list = await fetchHomeProperties(api, {});
      setCatalog(list);
    } catch (error) {
      if (!cachedCatalog) {
        toast.error(error.response?.data?.message || 'Unable to load properties for comparison');
      }
    } finally {
      setLoadingCatalog(false);
    }
  };

  useEffect(() => {
    if (!cachedCatalog) setLoadingCatalog(true);
    refreshCatalog();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useRealtimeEvent(({ type }) => {
    if (
      ['property:approval_updated', 'property:updated', 'property:deleted', 'review:created'].includes(
        type
      )
    ) {
      refreshCatalog();
    }
  });

  // Hydrate selected items from latest catalog data when available
  const comparedProperties = useMemo(() => {
    const byId = new Map(catalog.map((p) => [p._id, p]));
    return compareList.map((item) => byId.get(item._id) || item);
  }, [compareList, catalog]);

  const slots = Array.from({ length: MAX_COMPARE }, (_, idx) => comparedProperties[idx] || null);

  // Determine smart winners across currently compared properties
  const highlights = useMemo(() => {
    if (comparedProperties.length < 2) return {};

    const listingTypes = new Set(comparedProperties.map((p) => p.listingType));
    const sameListingType = listingTypes.size === 1;

    const minPrice = sameListingType
      ? Math.min(...comparedProperties.map((p) => Number(p.price || Infinity)))
      : null;
    const maxPrice = sameListingType
      ? Math.max(...comparedProperties.map((p) => Number(p.price || 0)))
      : null;

    const ppsfList = comparedProperties.map(getPricePerSqFt).filter((v) => v !== null);
    const minPpsf =
      sameListingType && ppsfList.length >= 2 ? Math.min(...ppsfList) : null;
    const maxPpsf =
      sameListingType && ppsfList.length >= 2 ? Math.max(...ppsfList) : null;

    const areas = comparedProperties.map((p) => Number(p.areaSqFt || 0)).filter((v) => v > 0);
    const maxArea = areas.length >= 2 ? Math.max(...areas) : null;
    const minArea = areas.length >= 2 ? Math.min(...areas) : null;

    const ratings = comparedProperties
      .map((p) => Number(p.averageRating || 0))
      .filter((v) => v > 0);
    const maxRating = ratings.length >= 2 ? Math.max(...ratings) : null;
    const minRating = ratings.length >= 2 ? Math.min(...ratings) : null;

    const amenityCounts = comparedProperties.map((p) => p.amenities?.length || 0);
    const maxAmenities = Math.max(...amenityCounts);
    const minAmenities = Math.min(...amenityCounts);

    return {
      bestPrice: minPrice !== maxPrice ? minPrice : null,
      bestPpsf: minPpsf !== maxPpsf ? minPpsf : null,
      largestArea: maxArea !== minArea ? maxArea : null,
      topRating: maxRating !== minRating ? maxRating : null,
      mostAmenities: maxAmenities !== minAmenities && maxAmenities > 0 ? maxAmenities : null,
    };
  }, [comparedProperties]);

  // Union of all amenities present on any compared property
  const allAmenities = useMemo(() => {
    const set = new Set();
    comparedProperties.forEach((p) => {
      (p.amenities || []).forEach((am) => set.add(am));
    });
    return Array.from(set);
  }, [comparedProperties]);

  const filteredCatalog = useMemo(() => {
    const selectedIds = new Set(comparedProperties.map((p) => p._id));
    const q = searchQuery.trim().toLowerCase();
    return catalog.filter((item) => {
      if (selectedIds.has(item._id)) return false;
      if (!q) return true;
      return (
        item.title?.toLowerCase().includes(q) ||
        item.location?.city?.toLowerCase().includes(q) ||
        item.location?.area?.toLowerCase().includes(q) ||
        item.propertyType?.toLowerCase().includes(q) ||
        item.category?.toLowerCase().includes(q)
      );
    });
  }, [catalog, comparedProperties, searchQuery]);

  const handleSelectFromPicker = (property) => {
    if (pickerSlotIndex !== null && slots[pickerSlotIndex]) {
      replaceAtIndex(pickerSlotIndex, property);
      toast.success(`Swapped with "${property.title}"`);
    } else {
      addToCompare(property);
      toast.success(`Added "${property.title}" to comparison`);
    }
    setPickerSlotIndex(null);
    setSearchQuery('');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-indigo-600 transition-colors mb-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Link>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
              <ArrowLeftRight className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-[#1E1B4B]">
                Compare Properties
              </h1>
              <p className="text-xs sm:text-sm text-slate-500">
                Select up to {MAX_COMPARE} properties to compare pricing, space, highlights, and amenities side-by-side.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {comparedProperties.length > 0 && (
            <button
              type="button"
              onClick={clearCompare}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear All
            </button>
          )}
        </div>
      </div>

      {/* Prompt Banner if < 2 properties selected */}
      {comparedProperties.length < 2 && (
        <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Award className="w-5 h-5 text-indigo-600 shrink-0" />
            <p className="text-sm font-medium text-indigo-950">
              {comparedProperties.length === 0
                ? 'Choose at least 2 properties below (or from the home listings) to start comparing.'
                : 'Select one more property in the next column to view side-by-side winners and amenity differences.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPickerSlotIndex(comparedProperties.length)}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm transition-colors"
          >
            + Select Property Now
          </button>
        </div>
      )}

      {/* Responsive Side-by-Side Comparison Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 align-top">
                <th className="w-48 sm:w-56 p-4 sm:p-5 sticky left-0 z-10 bg-slate-50 border-r border-slate-200 align-middle">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Property Overview
                  </span>
                  <p className="text-xs font-medium text-slate-400 mt-1">
                    {comparedProperties.length} of {MAX_COMPARE} selected
                  </p>
                </th>

                {slots.map((prop, slotIdx) => (
                  <th key={prop?._id || `empty-${slotIdx}`} className="w-64 sm:w-72 p-4 sm:p-5 border-r last:border-r-0 border-slate-200/70 font-normal">
                    {prop ? (
                      <div className="space-y-3">
                        <div className="relative aspect-[16/10] rounded-2xl overflow-hidden bg-slate-100 border border-slate-200">
                          <img
                            src={optimizeImageUrl(prop.images?.[0] || FALLBACK_IMAGE, 800)}
                            alt={prop.title}
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => removeFromCompare(prop._id)}
                            aria-label={`Remove ${prop.title}`}
                            className="absolute top-2 right-2 w-7 h-7 rounded-full bg-slate-950/75 hover:bg-rose-600 text-white flex items-center justify-center transition-colors"
                          >
                            <X className="w-4 h-4" />
                          </button>
                          <span
                            className={`absolute top-2 left-2 px-2 py-0.5 rounded-md text-[10px] font-bold ${
                              prop.listingType === 'Sale'
                                ? 'bg-[#1E1B4B] text-white'
                                : 'bg-emerald-600 text-white'
                            }`}
                          >
                            For {prop.listingType}
                          </span>
                        </div>

                        <div>
                          <Link
                            to={`/properties/${prop._id}`}
                            className="font-heading text-base font-bold text-[#1E1B4B] hover:text-indigo-600 line-clamp-2 transition-colors"
                          >
                            {prop.title}
                          </Link>
                          <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                            <MapPin className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                            <span className="truncate">
                              {prop.location?.area}, {prop.location?.city}
                            </span>
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => setPickerSlotIndex(slotIdx)}
                            className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 hover:underline"
                          >
                            Change Property
                          </button>
                          <Link
                            to={`/properties/${prop._id}`}
                            className="inline-flex items-center gap-1 text-xs font-bold text-slate-700 hover:text-indigo-600"
                          >
                            Details
                            <ArrowRight className="w-3 h-3" />
                          </Link>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setPickerSlotIndex(slotIdx)}
                        className="w-full h-56 rounded-2xl border-2 border-dashed border-slate-300 hover:border-indigo-400 bg-slate-50/60 hover:bg-indigo-50/40 flex flex-col items-center justify-center gap-2 text-slate-500 hover:text-indigo-700 transition-all p-4"
                      >
                        <div className="w-11 h-11 rounded-full bg-white border border-slate-200 shadow-sm flex items-center justify-center">
                          <Plus className="w-5 h-5" />
                        </div>
                        <span className="text-sm font-bold">Select Property {slotIdx + 1}</span>
                        <span className="text-[11px] text-slate-400">
                          Click to browse approved listings
                        </span>
                      </button>
                    )}
                  </th>
                ))}
              </tr>
            </thead>

            {comparedProperties.length > 0 && (
              <tbody className="divide-y divide-slate-100 text-sm">
                {/* Price */}
                <CompareRow label="Listed Price">
                  {slots.map((prop, idx) => {
                    if (!prop) return <EmptyCell key={idx} />;
                    const isBest = highlights.bestPrice && prop.price === highlights.bestPrice;
                    return (
                      <td key={prop._id} className="p-4 sm:p-5 border-r last:border-r-0 border-slate-100">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-heading text-lg font-extrabold text-[#1E1B4B]">
                            {formatPrice(prop.price, prop.listingType)}
                          </span>
                          {isBest && (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                              Best Price
                            </span>
                          )}
                        </div>
                      </td>
                    );
                  })}
                </CompareRow>

                {/* Price per sq.ft */}
                <CompareRow label="Price / sq.ft">
                  {slots.map((prop, idx) => {
                    if (!prop) return <EmptyCell key={idx} />;
                    const ppsf = getPricePerSqFt(prop);
                    const isBest = highlights.bestPpsf && ppsf === highlights.bestPpsf;
                    return (
                      <td key={prop._id} className="p-4 sm:p-5 border-r last:border-r-0 border-slate-100">
                        {ppsf ? (
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-slate-800">
                              ₹{ppsf.toLocaleString('en-IN')} / sq.ft
                            </span>
                            {isBest && (
                              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                                Best Value
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400">Not specified</span>
                        )}
                      </td>
                    );
                  })}
                </CompareRow>

                {/* Category & Property Type */}
                <CompareRow label="Type & Category">
                  {slots.map((prop, idx) =>
                    prop ? (
                      <td key={prop._id} className="p-4 sm:p-5 border-r last:border-r-0 border-slate-100">
                        <span className="font-semibold text-slate-800">{prop.propertyType}</span>
                        <span className="text-slate-400 mx-1.5">•</span>
                        <span className="text-xs font-semibold text-indigo-600">{prop.category}</span>
                      </td>
                    ) : (
                      <EmptyCell key={idx} />
                    )
                  )}
                </CompareRow>

                {/* Area Sq.Ft */}
                <CompareRow label="Total Area">
                  {slots.map((prop, idx) => {
                    if (!prop) return <EmptyCell key={idx} />;
                    const isLargest =
                      highlights.largestArea && prop.areaSqFt === highlights.largestArea;
                    return (
                      <td key={prop._id} className="p-4 sm:p-5 border-r last:border-r-0 border-slate-100">
                        {prop.areaSqFt > 0 ? (
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-slate-800">
                              {prop.areaSqFt.toLocaleString('en-IN')} sq.ft
                            </span>
                            {isLargest && (
                              <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 text-[10px] font-bold">
                                Largest Space
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                    );
                  })}
                </CompareRow>

                {/* Bedrooms & Bathrooms */}
                <CompareRow label="Bedrooms / Baths">
                  {slots.map((prop, idx) =>
                    prop ? (
                      <td key={prop._id} className="p-4 sm:p-5 border-r last:border-r-0 border-slate-100 font-medium text-slate-700">
                        {prop.bedrooms > 0 || prop.bathrooms > 0 ? (
                          <span>
                            {prop.bedrooms || 0} Beds • {prop.bathrooms || 0} Baths
                          </span>
                        ) : (
                          <span className="text-slate-400">N/A</span>
                        )}
                      </td>
                    ) : (
                      <EmptyCell key={idx} />
                    )
                  )}
                </CompareRow>

                {/* Location */}
                <CompareRow label="Location">
                  {slots.map((prop, idx) =>
                    prop ? (
                      <td key={prop._id} className="p-4 sm:p-5 border-r last:border-r-0 border-slate-100">
                        <p className="font-semibold text-slate-800">
                          {prop.location?.area}, {prop.location?.city}
                        </p>
                        {prop.location?.address && (
                          <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">
                            {prop.location.address}
                          </p>
                        )}
                      </td>
                    ) : (
                      <EmptyCell key={idx} />
                    )
                  )}
                </CompareRow>

                {/* Seller & Verification */}
                <CompareRow label="Listed By">
                  {slots.map((prop, idx) =>
                    prop ? (
                      <td key={prop._id} className="p-4 sm:p-5 border-r last:border-r-0 border-slate-100 space-y-1.5">
                        <p className="font-semibold text-slate-800">
                          {prop.sellerId?.companyName || prop.sellerId?.name || 'Verified Seller'}
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getRoleBadgeClass(
                              getPropertySellerLabel(prop)
                            )}`}
                          >
                            {getPropertySellerLabel(prop)}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${getStatusBadgeClass(
                              prop.approvalStatus
                            )}`}
                          >
                            <ShieldCheck className="w-3 h-3" />
                            {prop.approvalStatus}
                          </span>
                        </div>
                      </td>
                    ) : (
                      <EmptyCell key={idx} />
                    )
                  )}
                </CompareRow>

                {/* Buyer Rating */}
                <CompareRow label="Buyer Rating">
                  {slots.map((prop, idx) => {
                    if (!prop) return <EmptyCell key={idx} />;
                    const isTop =
                      highlights.topRating && prop.averageRating === highlights.topRating;
                    return (
                      <td key={prop._id} className="p-4 sm:p-5 border-r last:border-r-0 border-slate-100">
                        {prop.reviewCount > 0 ? (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                            <span className="font-bold text-slate-900">{prop.averageRating}</span>
                            <span className="text-xs text-slate-500">
                              ({prop.reviewCount} {prop.reviewCount === 1 ? 'review' : 'reviews'})
                            </span>
                            {isTop && (
                              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                                Top Rated
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">No reviews yet</span>
                        )}
                      </td>
                    );
                  })}
                </CompareRow>

                {/* Key Highlights */}
                <CompareRow label="Key Highlights">
                  {slots.map((prop, idx) =>
                    prop ? (
                      <td key={prop._id} className="p-4 sm:p-5 border-r last:border-r-0 border-slate-100 align-top">
                        {prop.keyHighlights?.length > 0 ? (
                          <ul className="space-y-1.5">
                            {prop.keyHighlights.map((point, pIdx) => (
                              <li key={pIdx} className="flex items-start gap-2 text-xs text-slate-700">
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0 mt-1.5" />
                                <span>{point}</span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <span className="text-xs text-slate-400">No key highlights listed</span>
                        )}
                      </td>
                    ) : (
                      <EmptyCell key={idx} />
                    )
                  )}
                </CompareRow>

                {/* Amenities Summary Count */}
                <CompareRow label="Amenities Count">
                  {slots.map((prop, idx) => {
                    if (!prop) return <EmptyCell key={idx} />;
                    const count = prop.amenities?.length || 0;
                    const isMost = highlights.mostAmenities && count === highlights.mostAmenities;
                    return (
                      <td key={prop._id} className="p-4 sm:p-5 border-r last:border-r-0 border-slate-100">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-800">{count} Included</span>
                          {isMost && (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                              Most Amenities
                            </span>
                          )}
                        </div>
                      </td>
                    );
                  })}
                </CompareRow>

                {/* Individual Amenity Matrix */}
                {allAmenities.map((amenity) => (
                  <CompareRow key={amenity} label={amenity} subtle>
                    {slots.map((prop, idx) => {
                      if (!prop) return <EmptyCell key={idx} />;
                      const hasAmenity = (prop.amenities || []).includes(amenity);
                      return (
                        <td key={prop._id} className="p-3.5 sm:px-5 border-r last:border-r-0 border-slate-100">
                          {hasAmenity ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                              Available
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
                              <Minus className="w-4 h-4" />
                              Not listed
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </CompareRow>
                ))}
              </tbody>
            )}
          </table>
        </div>
      </div>

      {/* Searchable Property Picker Modal */}
      {pickerSlotIndex !== null && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="font-heading text-lg font-extrabold text-[#1E1B4B]">
                  Select a Property to Compare
                </h2>
                <p className="text-xs text-slate-500">
                  Pick any verified listing to compare side-by-side
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPickerSlotIndex(null);
                  setSearchQuery('');
                }}
                className="p-2 rounded-xl text-slate-500 hover:bg-slate-100"
                aria-label="Close selector"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 border-b border-slate-100 bg-slate-50">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by property name, city, area, or type..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  autoFocus
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
              {loadingCatalog ? (
                <p className="text-sm text-slate-500 text-center py-8">Loading properties...</p>
              ) : filteredCatalog.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-8">
                  No additional matching properties available.
                </p>
              ) : (
                filteredCatalog.map((item) => (
                  <button
                    key={item._id}
                    type="button"
                    onClick={() => handleSelectFromPicker(item)}
                    className="w-full flex items-center justify-between gap-3 p-3 rounded-2xl border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/40 text-left transition-all"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={optimizeImageUrl(item.images?.[0] || FALLBACK_IMAGE, 400)}
                        alt={item.title}
                        className="w-16 h-12 rounded-xl object-cover shrink-0 bg-slate-100"
                      />
                      <div className="min-w-0">
                        <p className="font-heading text-sm font-bold text-[#1E1B4B] truncate">
                          {item.title}
                        </p>
                        <p className="text-xs text-slate-500 truncate">
                          {item.location?.area}, {item.location?.city} • {item.propertyType} ({item.listingType})
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-heading text-sm font-extrabold text-indigo-700">
                        {formatPrice(item.price, item.listingType)}
                      </p>
                      <span className="text-[11px] font-semibold text-indigo-600">Select →</span>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function CompareRow({ label, subtle = false, children }) {
  return (
    <tr className={subtle ? 'bg-slate-50/40' : 'hover:bg-slate-50/50 transition-colors'}>
      <th className="p-4 sm:p-5 sticky left-0 z-10 bg-white border-r border-slate-200 font-semibold text-xs sm:text-sm text-slate-600">
        {label}
      </th>
      {children}
    </tr>
  );
}

function EmptyCell() {
  return (
    <td className="p-4 sm:p-5 border-r last:border-r-0 border-slate-100 text-slate-300 text-xs">
      —
    </td>
  );
}
