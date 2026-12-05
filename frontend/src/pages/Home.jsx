import { useEffect, useRef, useState } from 'react';
import {
  Building2,
  Home as HomeIcon,
  IndianRupee,
  MapPin,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import PropertyCard from '../components/PropertyCard';
import { SELLER_ROLES } from '../utils/formatters';
import {
  buildHomePropertiesKey,
  fetchHomeProperties,
  getCached,
} from '../utils/dataCache';
import { useRealtimeEvent } from '../context/RealtimeContext';

const CATEGORIES = ['All', 'Residential', 'Commercial', 'Plot'];
const PROPERTY_TYPES = ['All', 'Flat', 'Villa', 'Office', 'Shop', 'Land'];
const LISTING_TYPES = ['All', 'Sale', 'Rent'];

const INITIAL_FILTERS = {
  search: '',
  location: '',
  minPrice: '',
  maxPrice: '',
  category: 'All',
  propertyType: 'All',
  sellerType: 'All',
  listingType: 'All',
  sort: 'newest',
};

export default function Home() {
  const getInitialFilters = () => {
    if (sessionStorage.getItem('home_should_restore') === '1') {
      try {
        const saved = sessionStorage.getItem('home_filters');
        if (saved) return { ...INITIAL_FILTERS, ...JSON.parse(saved) };
      } catch {
        // Fallback to defaults if sessionStorage contains invalid JSON
      }
    }
    return INITIAL_FILTERS;
  };

  const [filters, setFilters] = useState(getInitialFilters);
  const initialCachedProperties = getCached(buildHomePropertiesKey(filters));
  const [properties, setProperties] = useState(() => initialCachedProperties || []);
  const [loading, setLoading] = useState(() => !initialCachedProperties);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const listingsRef = useRef(null);

  const scrollToListings = () => {
    setTimeout(() => {
      listingsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const fetchProperties = async (
    activeFilters = filters,
    shouldScroll = false,
    { silent = false } = {}
  ) => {
    const cachedForKey = getCached(buildHomePropertiesKey(activeFilters));
    if (cachedForKey) {
      setProperties(cachedForKey);
      setLoading(false);
    } else if (!silent && properties.length === 0) {
      setLoading(true);
    }

    try {
      const freshProperties = await fetchHomeProperties(api, activeFilters);
      setProperties(freshProperties);
      if (shouldScroll) scrollToListings();
    } catch (error) {
      if (!cachedForKey && properties.length === 0) {
        toast.error(error.response?.data?.message || 'Failed to load properties');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProperties(filters, false, { silent: Boolean(initialCachedProperties) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useRealtimeEvent(({ type }) => {
    if (
      [
        'property:approval_updated',
        'property:updated',
        'property:deleted',
        'review:created',
        'profile:updated',
        'seller:approval_updated',
        'user:deleted',
      ].includes(type)
    ) {
      fetchProperties(filters, false, { silent: true });
    }
  });

  // Restore exact scroll position after listings render when returning from a property view
  useEffect(() => {
    if (!loading && sessionStorage.getItem('home_should_restore') === '1') {
      const savedY = Number(sessionStorage.getItem('home_scroll_y') || 0);
      sessionStorage.removeItem('home_should_restore');
      if (savedY > 0) {
        requestAnimationFrame(() => {
          window.scrollTo({ top: savedY, behavior: 'instant' });
        });
      }
    }
  }, [loading]);

  const handleFilterChange = (key, value, autoFetch = true) => {
    const updated = { ...filters, [key]: value };
    setFilters(updated);
    sessionStorage.setItem('home_filters', JSON.stringify(updated));
    if (autoFetch) {
      fetchProperties(updated, true);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    sessionStorage.setItem('home_filters', JSON.stringify(filters));
    fetchProperties(filters, true);
  };

  const handleReset = () => {
    setFilters(INITIAL_FILTERS);
    sessionStorage.removeItem('home_filters');
    fetchProperties(INITIAL_FILTERS, false);
  };

  const pillBtnClass = (active) =>
    `px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
      active
        ? 'bg-[#1E1B4B] text-white border-[#1E1B4B] shadow-sm'
        : 'bg-slate-50 text-slate-600 border-slate-200/80 hover:border-indigo-300 hover:bg-indigo-50/50'
    }`;

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Full-Width Architectural Hero Banner */}
      <section className="relative bg-[#1E1B4B] text-white overflow-hidden">
        <img
          src="https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1600&q=80"
          alt="Luxury architectural residence"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#1E1B4B]/90 via-[#1E1B4B]/75 to-slate-950/65" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 relative z-10">
          <div className="max-w-3xl space-y-4">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-xs font-semibold tracking-wide text-amber-300">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              Verified Owners, Agencies, Channel Partners &amp; Builders
            </div>
            <h1 className="font-heading text-3xl sm:text-5xl lg:text-[52px] font-extrabold tracking-tight leading-[1.12]">
              Find Exceptional Spaces Built Around Your Life
            </h1>
            <p className="text-base sm:text-lg text-indigo-100/90 max-w-2xl leading-relaxed">
              Explore curated residential, commercial, and plot opportunities with instant site
              visit scheduling and transparent inquiry tracking.
            </p>
          </div>

          {/* Floating Glassmorphic Quick Search Bar */}
          <form
            onSubmit={handleSearchSubmit}
            className="mt-9 p-2.5 sm:p-3 rounded-2xl bg-white/15 backdrop-blur-xl border border-white/25 shadow-2xl max-w-5xl"
          >
            <div className="bg-white rounded-xl p-2 grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
              {/* Location */}
              <div className="md:col-span-4 flex items-center gap-2.5 px-3 py-2.5 rounded-lg bg-slate-50 border border-slate-200/80 focus-within:border-indigo-600 focus-within:bg-white transition-colors">
                <MapPin className="w-4 h-4 text-amber-600 shrink-0" />
                <input
                  type="text"
                  value={filters.location}
                  onChange={(e) => handleFilterChange('location', e.target.value, false)}
                  placeholder="City or Locality (e.g. Kolkata)"
                  className="w-full bg-transparent text-sm font-medium text-slate-800 placeholder-slate-400 focus:outline-none"
                />
              </div>

              {/* Property Type */}
              <div className="md:col-span-3 flex items-center gap-2 px-3 py-2.5 rounded-lg bg-slate-50 border border-slate-200/80 focus-within:border-indigo-600 focus-within:bg-white transition-colors">
                <HomeIcon className="w-4 h-4 text-indigo-600 shrink-0" />
                <select
                  value={filters.propertyType}
                  onChange={(e) => handleFilterChange('propertyType', e.target.value, false)}
                  className="w-full bg-transparent text-sm font-semibold text-slate-800 focus:outline-none"
                >
                  {PROPERTY_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t === 'All' ? 'All Property Types' : t}
                    </option>
                  ))}
                </select>
              </div>

              {/* Max Budget */}
              <div className="md:col-span-3 flex items-center gap-2 px-3 py-2.5 rounded-lg bg-slate-50 border border-slate-200/80 focus-within:border-indigo-600 focus-within:bg-white transition-colors">
                <IndianRupee className="w-4 h-4 text-emerald-600 shrink-0" />
                <input
                  type="number"
                  min="0"
                  value={filters.maxPrice}
                  onChange={(e) => handleFilterChange('maxPrice', e.target.value, false)}
                  placeholder="Max Budget (₹)"
                  className="w-full bg-transparent text-sm font-medium text-slate-800 placeholder-slate-400 focus:outline-none"
                />
              </div>

              {/* Search CTA */}
              <div className="md:col-span-2">
                <button
                  type="submit"
                  className="w-full py-3 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-sm hover:shadow-md transition-all inline-flex items-center justify-center gap-2"
                >
                  <Search className="w-4 h-4" />
                  Search
                </button>
              </div>
            </div>
          </form>
        </div>
      </section>

      {/* Main Content: Collapsible Filter Sidebar + Property Grid */}
      <main
        ref={listingsRef}
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 scroll-mt-20"
      >
        {/* Top Marketplace Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="font-heading text-2xl font-extrabold text-slate-900">
              Curated Properties
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Refine by listing type, category, seller role, or budget range
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <select
              value={filters.sort}
              onChange={(e) => handleFilterChange('sort', e.target.value, true)}
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 shadow-sm focus:outline-none focus:border-indigo-600"
            >
              <option value="newest">Sort: Newest First</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="rating">Highest Rated</option>
            </select>

            <button
              type="button"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 shadow-sm transition-colors"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-600" />
              {sidebarOpen ? 'Hide Filters' : 'Show Filters'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* Collapsible Filter Sidebar */}
          {sidebarOpen && (
            <aside className="lg:col-span-3 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-5 lg:sticky lg:top-24">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="font-heading text-sm font-bold text-slate-900 flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-indigo-600" />
                  Filters
                </h3>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset Filters
                </button>
              </div>

              {/* Keyword Search */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Keyword
                </label>
                <input
                  type="text"
                  value={filters.search}
                  onChange={(e) => handleFilterChange('search', e.target.value, false)}
                  onKeyDown={(e) => e.key === 'Enter' && fetchProperties(filters, true)}
                  placeholder="Project, title, area..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 text-xs font-medium focus:outline-none focus:bg-white focus:border-indigo-600"
                />
              </div>

              {/* Sale / Rent Pills */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Listing Type
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {LISTING_TYPES.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => handleFilterChange('listingType', t, true)}
                      className={pillBtnClass(filters.listingType === t)}
                    >
                      {t === 'All' ? 'All' : `For ${t}`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Category Pills */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Category
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {CATEGORIES.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => handleFilterChange('category', c, true)}
                      className={pillBtnClass(filters.category === c)}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              {/* Property Type Pills */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Property Type
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {PROPERTY_TYPES.map((pt) => (
                    <button
                      key={pt}
                      type="button"
                      onClick={() => handleFilterChange('propertyType', pt, true)}
                      className={pillBtnClass(filters.propertyType === pt)}
                    >
                      {pt}
                    </button>
                  ))}
                </div>
              </div>

              {/* Price Range */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Price Range (₹)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min="0"
                    value={filters.minPrice}
                    onChange={(e) => handleFilterChange('minPrice', e.target.value, false)}
                    onKeyDown={(e) => e.key === 'Enter' && fetchProperties(filters, true)}
                    placeholder="Min ₹"
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50/70 text-xs font-medium focus:outline-none focus:bg-white focus:border-indigo-600"
                  />
                  <input
                    type="number"
                    min="0"
                    value={filters.maxPrice}
                    onChange={(e) => handleFilterChange('maxPrice', e.target.value, false)}
                    onKeyDown={(e) => e.key === 'Enter' && fetchProperties(filters, true)}
                    placeholder="Max ₹"
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50/70 text-xs font-medium focus:outline-none focus:bg-white focus:border-indigo-600"
                  />
                </div>
              </div>

              {/* Seller Type Pills */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Seller Type
                </label>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleFilterChange('sellerType', 'All', true)}
                    className={pillBtnClass(filters.sellerType === 'All')}
                  >
                    All
                  </button>
                  {SELLER_ROLES.map((sr) => (
                    <button
                      key={sr}
                      type="button"
                      onClick={() => handleFilterChange('sellerType', sr, true)}
                      className={pillBtnClass(filters.sellerType === sr)}
                    >
                      {sr}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => fetchProperties(filters, true)}
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm transition-colors"
              >
                Apply Filters
              </button>
            </aside>
          )}

          {/* Property Grid */}
          <div className={sidebarOpen ? 'lg:col-span-9' : 'lg:col-span-12'}>
            {loading ? (
              <div
                className={`grid grid-cols-1 sm:grid-cols-2 ${
                  sidebarOpen ? 'xl:grid-cols-3' : 'lg:grid-cols-3'
                } gap-6`}
              >
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div
                    key={n}
                    className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden animate-pulse"
                  >
                    <div className="aspect-[16/10] bg-slate-200" />
                    <div className="p-5 space-y-3">
                      <div className="h-3 bg-slate-200 rounded w-1/4" />
                      <div className="h-5 bg-slate-200 rounded w-3/4" />
                      <div className="h-3.5 bg-slate-200 rounded w-1/2" />
                      <div className="pt-3 border-t border-slate-100 flex justify-between">
                        <div className="h-3 bg-slate-200 rounded w-1/3" />
                        <div className="h-3 bg-slate-200 rounded w-1/4" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : properties.length === 0 ? (
              <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-12 text-center space-y-4">
                <div className="w-16 h-16 mx-auto rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <Building2 className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="font-heading text-lg font-bold text-slate-900">
                    No matching properties found
                  </h3>
                  <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
                    Try expanding your budget range, clearing the locality keyword, or resetting
                    seller filters.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                  Reset All Filters
                </button>
              </div>
            ) : (
              <div
                className={`grid grid-cols-1 sm:grid-cols-2 ${
                  sidebarOpen ? 'xl:grid-cols-3' : 'lg:grid-cols-3'
                } gap-6`}
              >
                {properties.map((property) => (
                  <PropertyCard key={property._id} property={property} />
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
