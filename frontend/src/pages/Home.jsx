import { useEffect, useRef, useState } from 'react';
import { Search, SlidersHorizontal, RotateCcw, Sparkles, Building, MapPin } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import PropertyCard from '../components/PropertyCard';
import { SELLER_ROLES } from '../utils/formatters';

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
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(true);
  const listingsRef = useRef(null);

  const scrollToListings = () => {
    setTimeout(() => {
      listingsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const fetchProperties = async (activeFilters = filters, shouldScroll = false) => {
    setLoading(true);
    try {
      const params = {};
      Object.entries(activeFilters).forEach(([key, value]) => {
        if (value && value !== 'All') params[key] = value;
      });
      const { data } = await api.get('/properties', { params });
      setProperties(data.properties || []);
      if (shouldScroll) scrollToListings();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to load properties');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProperties(INITIAL_FILTERS, false);
  }, []);

  const handleFilterChange = (key, value) => {
    const updated = { ...filters, [key]: value };
    setFilters(updated);
    if (['category', 'propertyType', 'sellerType', 'listingType', 'sort'].includes(key)) {
      fetchProperties(updated, true);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchProperties(filters, true);
  };

  const handleReset = () => {
    setFilters(INITIAL_FILTERS);
    fetchProperties(INITIAL_FILTERS, false);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Vibrant Hero Banner */}
      <section className="hero-gradient text-white relative overflow-hidden">
        <div className="absolute inset-0 opacity-15 bg-[radial-gradient(circle_at_top_right,_#ffffff_0%,_transparent_60%)]" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 relative">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 backdrop-blur-sm text-xs font-bold uppercase tracking-wider mb-4">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              Verified Multi-Seller Real Estate Platform
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              Discover Your Next Home, Office, or Investment Plot
            </h1>
            <p className="mt-3 text-base sm:text-lg text-indigo-50 font-medium max-w-2xl">
              Connect directly with approved Owners, Builders, Agencies, and Channel Partners.
              Schedule conflict-free site visits and track inquiries end to end.
            </p>
          </div>

          {/* Search Bar */}
          <form
            onSubmit={handleSearchSubmit}
            className="mt-8 bg-white p-2.5 rounded-2xl shadow-xl shadow-indigo-950/15 flex flex-col sm:flex-row gap-2.5 max-w-4xl"
          >
            <div className="flex-1 flex items-center gap-2.5 px-3 py-2 bg-slate-50 rounded-xl border border-slate-200 focus-within:border-indigo-500 focus-within:bg-white transition-colors">
              <Search className="w-5 h-5 text-indigo-500 shrink-0" />
              <input
                type="text"
                value={filters.search}
                onChange={(e) => handleFilterChange('search', e.target.value)}
                placeholder="Search title, locality, or project name..."
                className="w-full bg-transparent text-sm font-medium text-slate-800 placeholder-slate-400 focus:outline-none"
              />
            </div>

            <div className="sm:w-56 flex items-center gap-2.5 px-3 py-2 bg-slate-50 rounded-xl border border-slate-200 focus-within:border-indigo-500 focus-within:bg-white transition-colors">
              <MapPin className="w-5 h-5 text-rose-500 shrink-0" />
              <input
                type="text"
                value={filters.location}
                onChange={(e) => handleFilterChange('location', e.target.value)}
                placeholder="City or Area..."
                className="w-full bg-transparent text-sm font-medium text-slate-800 placeholder-slate-400 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-700 hover:to-sky-700 text-white font-bold text-sm shadow-md transition-all shrink-0"
            >
              Search Properties
            </button>
          </form>

          {/* Quick Category Pills */}
          <div className="mt-5 flex flex-wrap items-center gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => handleFilterChange('category', cat)}
                className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
                  filters.category === cat
                    ? 'bg-white text-indigo-700 shadow-md'
                    : 'bg-white/20 text-white hover:bg-white/30'
                }`}
              >
                {cat === 'All' ? 'All Categories' : cat}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Filter Toolbar */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-4 sm:p-5 mb-8">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <SlidersHorizontal className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">Filter Marketplace</h2>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => fetchProperties(filters, true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 transition-colors"
              >
                Apply Filters
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
              <button
                type="button"
                onClick={() => setShowFilters(!showFilters)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 transition-colors"
              >
                {showFilters ? 'Hide Filters' : 'Show Filters'}
              </button>
            </div>
          </div>

          {showFilters && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 pt-3 border-t border-slate-100">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Listing Type
                </label>
                <select
                  value={filters.listingType}
                  onChange={(e) => handleFilterChange('listingType', e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium focus:outline-none focus:border-indigo-500"
                >
                  {LISTING_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t === 'All' ? 'Buy & Rent' : `For ${t}`}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Property Type
                </label>
                <select
                  value={filters.propertyType}
                  onChange={(e) => handleFilterChange('propertyType', e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium focus:outline-none focus:border-indigo-500"
                >
                  {PROPERTY_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t === 'All' ? 'All Types' : t}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Seller Type
                </label>
                <select
                  value={filters.sellerType}
                  onChange={(e) => handleFilterChange('sellerType', e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium focus:outline-none focus:border-indigo-500"
                >
                  <option value="All">All Sellers</option>
                  {SELLER_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Min Price (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={filters.minPrice}
                  onChange={(e) => handleFilterChange('minPrice', e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && fetchProperties(filters, true)}
                  placeholder="e.g. 50000"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Max Price (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={filters.maxPrice}
                  onChange={(e) => handleFilterChange('maxPrice', e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && fetchProperties(filters, true)}
                  placeholder="e.g. 30000000"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Sort By
                </label>
                <select
                  value={filters.sort}
                  onChange={(e) => handleFilterChange('sort', e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium focus:outline-none focus:border-indigo-500"
                >
                  <option value="newest">Newest First</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="rating">Highest Rated</option>
                </select>
              </div>
            </div>
          )}
        </div>

        {/* Listings Grid */}
        <div ref={listingsRef} className="scroll-mt-20">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="bg-white rounded-2xl border border-slate-200 overflow-hidden animate-pulse"
              >
                <div className="h-56 bg-slate-200" />
                <div className="p-4 space-y-3">
                  <div className="h-5 bg-slate-200 rounded w-3/4" />
                  <div className="h-4 bg-slate-200 rounded w-1/2" />
                  <div className="h-4 bg-slate-200 rounded w-full" />
                </div>
              </div>
            ))}
          </div>
        ) : properties.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
              <Building className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">No properties match your filters</h3>
            <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
              Try widening your price range, clearing the city filter, or exploring all categories.
            </p>
            <button
              onClick={handleReset}
              className="mt-5 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-bold hover:bg-indigo-700 transition-colors"
            >
              Show All Properties
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {properties.map((property) => (
              <PropertyCard key={property._id} property={property} />
            ))}
          </div>
        )}
        </div>
      </main>
    </div>
  );
}
