import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Home as HomeIcon,
  IndianRupee,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import PropertyCard from '../components/PropertyCard';
import { useAuth } from '../context/AuthContext';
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

const HERO_SLIDES = [
  {
    id: 'residences',
    tag: 'Featured Builder Residences',
    subtitle: 'Curated luxury apartments, penthouses & gated villa communities across top cities.',
    image:
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1600&q=80',
    alt: 'Featured luxury residential architecture',
  },
  {
    id: 'commercial',
    tag: 'Verified Commercial Spaces',
    subtitle: 'Grade-A corporate offices, high-street retail & high-yield commercial investments.',
    image:
      'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1600&q=80',
    alt: 'Verified modern commercial office towers',
  },
  {
    id: 'plots',
    tag: 'Prime Residential Plots',
    subtitle: 'Clear-title gated plots and boutique estate land vetted by verified owners & partners.',
    image:
      'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1600&q=80',
    alt: 'Prime residential estate and landscaped grounds',
  },
];

const QUICK_TABS = [
  { id: 'all', label: 'All' },
  { id: 'buy', label: 'Buy' },
  { id: 'rent', label: 'Rent' },
  { id: 'residential', label: 'Residential' },
  { id: 'commercial', label: 'Commercial' },
  { id: 'plot', label: 'Plots / Land' },
  { id: 'builder', label: 'Builder Projects' },
];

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
  const { user } = useAuth();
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
  const [heroSlide, setHeroSlide] = useState(0);
  const [budgetPopoverOpen, setBudgetPopoverOpen] = useState(false);
  const listingsRef = useRef(null);
  const budgetPopoverRef = useRef(null);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (budgetPopoverRef.current && !budgetPopoverRef.current.contains(e.target)) {
        setBudgetPopoverOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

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

  const activeQuickTab =
    filters.sellerType === 'Builder'
      ? 'builder'
      : filters.category === 'Residential'
        ? 'residential'
        : filters.category === 'Commercial'
          ? 'commercial'
          : filters.category === 'Plot'
            ? 'plot'
            : filters.listingType === 'Sale'
              ? 'buy'
              : filters.listingType === 'Rent'
                ? 'rent'
                : 'all';

  const handleQuickTabSelect = (tabId) => {
    const updated = {
      ...filters,
      listingType: tabId === 'buy' ? 'Sale' : tabId === 'rent' ? 'Rent' : 'All',
      category:
        tabId === 'residential'
          ? 'Residential'
          : tabId === 'commercial'
            ? 'Commercial'
            : tabId === 'plot'
              ? 'Plot'
              : 'All',
      sellerType: tabId === 'builder' ? 'Builder' : 'All',
    };
    setFilters(updated);
    sessionStorage.setItem('home_filters', JSON.stringify(updated));
    fetchProperties(updated, false);
  };

  const hasActiveFilters =
    Boolean(filters.search?.trim()) ||
    Boolean(filters.location?.trim()) ||
    Boolean(filters.minPrice) ||
    Boolean(filters.maxPrice) ||
    filters.category !== 'All' ||
    filters.propertyType !== 'All' ||
    filters.sellerType !== 'All' ||
    filters.listingType !== 'All';

  const extraFilterCount =
    (filters.minPrice || filters.maxPrice ? 1 : 0) + (filters.sellerType !== 'All' ? 1 : 0);

  const currentSlide = HERO_SLIDES[heroSlide] || HERO_SLIDES[0];

  const handlePrevSlide = () => {
    setHeroSlide((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  };

  const handleNextSlide = () => {
    setHeroSlide((prev) => (prev + 1) % HERO_SLIDES.length);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Compact Widescreen Architectural Hero Banner */}
      <section className="relative h-[280px] sm:h-[330px] md:h-[360px] bg-[#1E1B4B] text-white overflow-hidden">
        {HERO_SLIDES.map((slide, idx) => (
          <img
            key={slide.id}
            src={slide.image}
            alt={slide.alt}
            loading={idx === 0 ? 'eager' : 'lazy'}
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ${
              idx === heroSlide ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
          />
        ))}
        <div className="absolute inset-0 bg-gradient-to-r from-[#1E1B4B]/90 via-[#1E1B4B]/75 to-slate-950/60" />

        {/* Left / Right Carousel Arrows */}
        <button
          type="button"
          onClick={handlePrevSlide}
          aria-label="Previous showcase slide"
          className="flex absolute left-2 sm:left-4 lg:left-6 top-1/2 -translate-y-1/2 z-20 w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 items-center justify-center text-white transition-all"
        >
          <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>
        <button
          type="button"
          onClick={handleNextSlide}
          aria-label="Next showcase slide"
          className="flex absolute right-2 sm:right-4 lg:right-6 top-1/2 -translate-y-1/2 z-20 w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 items-center justify-center text-white transition-all"
        >
          <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>

        <div className="max-w-7xl mx-auto h-full px-11 sm:px-14 lg:px-16 pt-8 sm:pt-12 pb-16 sm:pb-20 relative z-10 flex flex-col justify-center">
          <div className="max-w-3xl space-y-2.5 sm:space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-[11px] font-semibold tracking-wide text-amber-300">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                {currentSlide.tag}
              </span>
              <span className="hidden sm:inline-flex items-center gap-1.5 ml-1">
                {HERO_SLIDES.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    aria-label={`Show ${s.tag}`}
                    onClick={() => setHeroSlide(idx)}
                    className={`h-1.5 rounded-full transition-all ${
                      idx === heroSlide ? 'w-5 bg-amber-300' : 'w-1.5 bg-white/40 hover:bg-white/70'
                    }`}
                  />
                ))}
              </span>
            </div>

            <h1 className="font-heading text-2xl sm:text-4xl lg:text-[42px] font-extrabold tracking-tight leading-[1.14]">
              Find Exceptional Spaces Built Around Your Life
            </h1>
            <p className="text-xs sm:text-sm md:text-base text-indigo-100/90 max-w-2xl leading-relaxed line-clamp-2">
              {currentSlide.subtitle}
            </p>
          </div>
        </div>
      </section>

      {/* Overlapping Floating Search & Filter Card (99acres-Style Positioning) */}
      <div className="px-4 sm:px-6 lg:px-8">
        <form
          onSubmit={handleSearchSubmit}
          className="max-w-5xl mx-auto -mt-14 sm:-mt-16 relative z-20 bg-white rounded-2xl shadow-xl border border-slate-100"
        >
          {/* Top Row: Quick Category / Listing Type Tabs + Post Property FREE CTA */}
          <div className="flex items-center justify-between gap-3 px-3 sm:px-5 border-b border-slate-100">
            <div className="flex items-center gap-1 sm:gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {QUICK_TABS.map((tab) => {
                const isActive = activeQuickTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleQuickTabSelect(tab.id)}
                    className={`whitespace-nowrap px-2.5 sm:px-3.5 py-3 text-xs sm:text-sm transition-colors border-b-2 -mb-px ${
                      isActive
                        ? 'border-indigo-600 text-indigo-600 font-semibold'
                        : 'border-transparent text-slate-600 font-medium hover:text-indigo-600'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="hidden md:flex items-center gap-3 pl-3 shrink-0">
              <span className="w-px h-6 bg-slate-200" />
              <Link
                to={user ? '/dashboard' : '/register'}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:text-indigo-600 transition-colors py-2 whitespace-nowrap"
              >
                <span>Post Property</span>
                <span className="px-1.5 py-0.5 rounded-md bg-emerald-500 text-white text-[10px] font-extrabold tracking-wide uppercase">
                  FREE
                </span>
              </Link>
            </div>
          </div>

          {/* Bottom Row: Main Search & Filter Bar */}
          <div className="p-2.5 sm:p-3 flex flex-col md:flex-row items-stretch md:items-center gap-2 md:gap-0">
            {/* Left Dropdown: Property Type */}
            <div className="md:w-48 shrink-0 flex items-center gap-2 px-3 py-2 md:border-r md:border-slate-200 bg-slate-50 md:bg-transparent rounded-xl md:rounded-none">
              <HomeIcon className="w-4 h-4 text-indigo-600 shrink-0" />
              <select
                value={filters.propertyType}
                onChange={(e) => handleFilterChange('propertyType', e.target.value, false)}
                aria-label="Property Type"
                className="w-full bg-transparent text-xs sm:text-sm font-semibold text-slate-800 focus:outline-none cursor-pointer"
              >
                {PROPERTY_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t === 'All' ? 'All Property Types' : t}
                  </option>
                ))}
              </select>
            </div>

            {/* Center Search Input: City, Locality, or Project */}
            <div className="flex-1 flex items-center gap-2.5 px-3 py-2 bg-slate-50 md:bg-transparent rounded-xl md:rounded-none">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                value={filters.search}
                onChange={(e) => handleFilterChange('search', e.target.value, false)}
                placeholder='Search city, locality, or project (e.g., "Action Area, Kolkata")'
                className="w-full bg-transparent text-xs sm:text-sm font-medium text-slate-800 placeholder-slate-400 focus:outline-none"
              />
            </div>

            {/* Right Controls: Budget & Seller Popover + Reset + Search */}
            <div className="flex items-center justify-between md:justify-end gap-2 pt-1 md:pt-0 md:pl-2">
              <div className="relative" ref={budgetPopoverRef}>
                <button
                  type="button"
                  onClick={() => setBudgetPopoverOpen((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap ${
                    extraFilterCount > 0 || budgetPopoverOpen
                      ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <IndianRupee className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Budget &amp; Seller</span>
                  {extraFilterCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-indigo-600 text-white text-[10px] font-bold">
                      {extraFilterCount}
                    </span>
                  )}
                  <ChevronDown className="w-3.5 h-3.5 opacity-70" />
                </button>

                {budgetPopoverOpen && (
                  <div className="absolute right-0 mt-2 w-72 sm:w-80 bg-white rounded-2xl border border-slate-200 shadow-2xl p-4 z-30 space-y-4">
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                        Budget Range (₹)
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="number"
                          min="0"
                          value={filters.minPrice}
                          onChange={(e) => handleFilterChange('minPrice', e.target.value, false)}
                          placeholder="Min ₹"
                          className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-800 focus:outline-none focus:bg-white focus:border-indigo-600"
                        />
                        <input
                          type="number"
                          min="0"
                          value={filters.maxPrice}
                          onChange={(e) => handleFilterChange('maxPrice', e.target.value, false)}
                          placeholder="Max ₹"
                          className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-800 focus:outline-none focus:bg-white focus:border-indigo-600"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                        Seller Type
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleFilterChange('sellerType', 'All', false)}
                          className={pillBtnClass(filters.sellerType === 'All')}
                        >
                          All
                        </button>
                        {SELLER_ROLES.map((sr) => (
                          <button
                            key={sr}
                            type="button"
                            onClick={() => handleFilterChange('sellerType', sr, false)}
                            className={pillBtnClass(filters.sellerType === sr)}
                          >
                            {sr}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => {
                          handleReset();
                          setBudgetPopoverOpen(false);
                        }}
                        className="text-xs font-semibold text-slate-500 hover:text-indigo-600"
                      >
                        Reset
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setBudgetPopoverOpen(false);
                          sessionStorage.setItem('home_filters', JSON.stringify(filters));
                          fetchProperties(filters, true);
                        }}
                        className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
                      >
                        Apply
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleReset}
                  title="Reset all filters"
                  aria-label="Reset all filters"
                  className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 hover:text-indigo-600 transition-colors shrink-0"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}

              <button
                type="submit"
                className="flex-1 md:flex-initial inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs sm:text-sm px-6 py-2.5 rounded-xl shadow-sm hover:shadow transition-all"
              >
                <Search className="w-4 h-4" />
                <span>Search</span>
              </button>
            </div>
          </div>

          {/* Mobile Post Property CTA bar */}
          <div className="flex md:hidden items-center justify-between px-3.5 py-2 border-t border-slate-100 bg-slate-50/70 rounded-b-2xl">
            <span className="text-[11px] font-medium text-slate-500">
              Own or list a property?
            </span>
            <Link
              to={user ? '/dashboard' : '/register'}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700"
            >
              <span>Post Property</span>
              <span className="px-1.5 py-0.5 rounded-md bg-emerald-500 text-white text-[10px] font-extrabold uppercase">
                FREE
              </span>
            </Link>
          </div>
        </form>
      </div>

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
