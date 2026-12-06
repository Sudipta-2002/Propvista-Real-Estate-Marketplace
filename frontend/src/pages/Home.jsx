import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Home as HomeIcon,
  IndianRupee,
  MapPin,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import PropertyCard from '../components/PropertyCard';
import { useAuth } from '../context/AuthContext';
import { SELLER_ROLES, optimizeImageUrl } from '../utils/formatters';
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
    quickActionLabel: 'Explore Residences',
    quickFilter: { category: 'Residential', sellerType: 'All', listingType: 'All' },
    subtitle: 'Sunlit luxury towers, designer apartments & gated communities.',
    image:
      'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=640&fm=webp&q=70',
    alt: 'Bright colorful modern residential apartment towers',
  },
  {
    id: 'commercial',
    tag: 'Verified Commercial Spaces',
    quickActionLabel: 'Explore Commercial',
    quickFilter: { category: 'Commercial', sellerType: 'All', listingType: 'All' },
    subtitle: 'Vibrant glass corporate hubs, retail high-streets & workspaces.',
    image:
      'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=640&fm=webp&q=65',
    alt: 'Bright modern glass commercial skyline buildings',
  },
  {
    id: 'plots',
    tag: 'Prime Villas & Plots',
    quickActionLabel: 'Explore Plots & Villas',
    quickFilter: { category: 'Plot', sellerType: 'All', listingType: 'All' },
    subtitle: 'Clear-title luxury estates, landscaped plots & sunny retreats.',
    image:
      'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=640&fm=webp&q=65',
    alt: 'Bright colorful modern luxury villa and estate',
  },
];

const POPULAR_CITIES = ['Kolkata', 'Mumbai', 'Bengaluru', 'Pune'];

const CURATED_COLLECTIONS = [
  {
    id: 'owner-direct',
    label: 'Owner Direct',
    tagline: 'Verified Owners',
    image:
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=320&fm=webp&q=65',
    patch: { sellerType: 'Individual Owner', category: 'All', propertyType: 'All', listingType: 'All' },
  },
  {
    id: 'builder-projects',
    label: 'Builder Projects',
    tagline: 'Flagship Towers',
    image:
      'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=320&fm=webp&q=65',
    patch: { sellerType: 'Builder', category: 'All', propertyType: 'All', listingType: 'All' },
  },
  {
    id: 'ready-flats',
    label: 'Ready Flats',
    tagline: 'Move-In Homes',
    image:
      'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=320&fm=webp&q=65',
    patch: { category: 'Residential', propertyType: 'Flat', sellerType: 'All', listingType: 'All' },
  },
  {
    id: 'commercial-spaces',
    label: 'Commercial Spaces',
    tagline: 'Offices & Retail',
    image:
      'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=320&fm=webp&q=65',
    patch: { category: 'Commercial', propertyType: 'All', sellerType: 'All', listingType: 'All' },
  },
  {
    id: 'investment-plots',
    label: 'Investment Plots',
    tagline: 'Clear-Title Land',
    image:
      'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=320&fm=webp&q=65',
    patch: { category: 'Plot', propertyType: 'All', sellerType: 'All', listingType: 'All' },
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
  const [heroPaused, setHeroPaused] = useState(false);
  const [budgetPopoverOpen, setBudgetPopoverOpen] = useState(false);
  const listingsRef = useRef(null);
  const budgetPopoverRef = useRef(null);

  useEffect(() => {
    if (heroPaused) return undefined;
    const timer = setInterval(() => {
      setHeroSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 2000);
    return () => clearInterval(timer);
  }, [heroPaused]);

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
    requestAnimationFrame(() => {
      listingsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const fetchProperties = async (
    activeFilters = filters,
    shouldScroll = false,
    { silent = false } = {}
  ) => {
    const cachedForKey = getCached(buildHomePropertiesKey(activeFilters));
    let didScroll = false;

    if (cachedForKey) {
      setProperties(cachedForKey);
      setLoading(false);
      if (shouldScroll) {
        scrollToListings();
        didScroll = true;
      }
    } else if (!silent && properties.length === 0) {
      setLoading(true);
    }

    try {
      const freshProperties = await fetchHomeProperties(api, activeFilters);
      setProperties(freshProperties);
      if (shouldScroll && !didScroll) {
        scrollToListings();
      }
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
        ? 'bg-teal-700 text-white border-teal-700 shadow-sm'
        : 'bg-slate-50 text-slate-600 border-slate-200/80 hover:border-teal-400 hover:bg-teal-50/60 hover:text-teal-800'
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
    const nextCategory =
      tabId === 'residential'
        ? 'Residential'
        : tabId === 'commercial'
          ? 'Commercial'
          : tabId === 'plot'
            ? 'Plot'
            : 'All';

    const compatibleTypes =
      nextCategory === 'Residential'
        ? ['All', 'Flat', 'Villa']
        : nextCategory === 'Commercial'
          ? ['All', 'Office', 'Shop']
          : nextCategory === 'Plot'
            ? ['All', 'Land']
            : null;

    const updated = {
      ...filters,
      listingType: tabId === 'buy' ? 'Sale' : tabId === 'rent' ? 'Rent' : 'All',
      category: nextCategory,
      propertyType:
        compatibleTypes && !compatibleTypes.includes(filters.propertyType)
          ? 'All'
          : tabId === 'all'
            ? 'All'
            : filters.propertyType,
      sellerType: tabId === 'builder' ? 'Builder' : 'All',
    };
    setFilters(updated);
    sessionStorage.setItem('home_filters', JSON.stringify(updated));
    fetchProperties(updated, true);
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
    <div className="min-h-screen bg-slate-50/80">
      {/* Compact Widescreen Architectural Hero Banner */}
      <section
        onMouseEnter={() => setHeroPaused(true)}
        onMouseLeave={() => setHeroPaused(false)}
        className="relative h-[280px] sm:h-[330px] md:h-[360px] bg-slate-950 text-white overflow-hidden"
      >
        {/* Auto-Scrolling Bright Colorful Building Carousel */}
        <div
          className="absolute inset-0 flex h-full w-full transition-transform duration-500 ease-out"
          style={{ transform: `translateX(-${heroSlide * 100}%)` }}
        >
          {HERO_SLIDES.map((slide, idx) => (
            <img
              key={slide.id}
              src={optimizeImageUrl(slide.image, 640, idx === 0 ? 70 : 65)}
              alt={slide.alt}
              loading={idx === 0 ? 'eager' : 'lazy'}
              fetchpriority={idx === 0 ? 'high' : undefined}
              decoding="async"
              className="w-full h-full object-cover shrink-0 grow-0 basis-full brightness-110 saturate-125"
            />
          ))}
        </div>

        {/* Light left-weighted readability scrim so colorful buildings stay bright & vivid */}
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/70 via-slate-900/35 to-transparent" />

        {/* Left / Right Carousel Arrows */}
        <button
          type="button"
          onClick={handlePrevSlide}
          aria-label="Previous showcase slide"
          className="flex absolute left-2 sm:left-4 lg:left-6 top-1/2 -translate-y-1/2 z-20 w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-white/25 hover:bg-white/40 backdrop-blur-md border border-white/40 items-center justify-center text-white shadow-md transition-all"
        >
          <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>
        <button
          type="button"
          onClick={handleNextSlide}
          aria-label="Next showcase slide"
          className="flex absolute right-2 sm:right-4 lg:right-6 top-1/2 -translate-y-1/2 z-20 w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-white/25 hover:bg-white/40 backdrop-blur-md border border-white/40 items-center justify-center text-white shadow-md transition-all"
        >
          <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>

        <div className="max-w-7xl mx-auto h-full px-11 sm:px-14 lg:px-16 pt-6 sm:pt-10 pb-16 sm:pb-20 relative z-10 flex items-center justify-between gap-6">
          {/* Left Side: Compact Headline & Slide Controls */}
          <div className="max-w-md lg:max-w-lg space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/20 backdrop-blur-md border border-white/30 text-[11px] font-bold tracking-wide text-amber-300 shadow-sm">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
                {currentSlide.tag}
              </span>
              <span className="inline-flex items-center ml-1">
                {HERO_SLIDES.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    aria-label={`Show ${s.tag}`}
                    onClick={() => setHeroSlide(idx)}
                    className="group/dot p-2 min-w-[24px] min-h-[24px] flex items-center justify-center"
                  >
                    <span
                      className={`h-1.5 rounded-full transition-all ${
                        idx === heroSlide
                          ? 'w-5 bg-amber-300'
                          : 'w-1.5 bg-white/50 group-hover/dot:bg-white/80'
                      }`}
                    />
                  </button>
                ))}
              </span>
            </div>

            <h1 className="font-heading text-xl sm:text-3xl lg:text-[34px] font-extrabold tracking-tight leading-[1.18] drop-shadow-md">
              Find Exceptional Spaces Built Around Your Life
            </h1>
            <p className="text-xs sm:text-sm text-white/95 max-w-md leading-relaxed line-clamp-2 drop-shadow">
              {currentSlide.subtitle}
            </p>
          </div>

          {/* Right Side: Attractive Glassmorphic Live Spotlight & Quick City Discovery Card */}
          <div className="hidden md:flex flex-col gap-3 w-[320px] lg:w-[365px] shrink-0 rounded-2xl bg-slate-950/40 backdrop-blur-md border border-white/30 p-4 shadow-2xl">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                <Sparkles className="w-3.5 h-3.5" />
                PropVista Highlights
              </span>
              <button
                type="button"
                onClick={() => {
                  const updated = { ...filters, ...currentSlide.quickFilter };
                  setFilters(updated);
                  sessionStorage.setItem('home_filters', JSON.stringify(updated));
                  fetchProperties(updated, true);
                }}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-white bg-teal-700 hover:bg-teal-800 px-2.5 py-1 rounded-lg transition-colors"
              >
                <span>{currentSlide.quickActionLabel}</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            {/* 3 Quick Stat Tiles */}
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-xl bg-white/15 border border-white/20 px-2.5 py-2 text-center">
                <p className="font-heading text-base font-extrabold text-white">
                  {properties.length > 0 ? `${properties.length}+` : 'Live'}
                </p>
                <p className="text-[10px] font-semibold text-slate-200">Verified Homes</p>
              </div>
              <div className="rounded-xl bg-white/15 border border-white/20 px-2.5 py-2 text-center">
                <p className="font-heading text-base font-extrabold text-teal-300">100%</p>
                <p className="text-[10px] font-semibold text-slate-200">Admin Vetted</p>
              </div>
              <div className="rounded-xl bg-white/15 border border-white/20 px-2.5 py-2 text-center">
                <p className="font-heading text-base font-extrabold text-amber-300">Instant</p>
                <p className="text-[10px] font-semibold text-slate-200">Site Visits</p>
              </div>
            </div>

            {/* Popular Cities Quick Jump Pills */}
            <div className="flex items-center flex-wrap gap-1.5 pt-0.5">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-white/80 mr-0.5">
                <MapPin className="w-3 h-3 text-amber-300" />
                Cities:
              </span>
              {POPULAR_CITIES.map((cityName) => (
                <button
                  key={cityName}
                  type="button"
                  onClick={() => handleFilterChange('search', cityName, true)}
                  className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border transition-colors ${
                    filters.search?.toLowerCase() === cityName.toLowerCase()
                      ? 'bg-amber-400 text-slate-950 border-amber-300'
                      : 'bg-white/15 hover:bg-white/25 text-white border-white/25'
                  }`}
                >
                  {cityName}
                </button>
              ))}
            </div>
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
                        ? 'border-teal-600 text-teal-700 font-semibold'
                        : 'border-transparent text-slate-600 font-medium hover:text-teal-700'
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
                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:text-teal-700 transition-colors py-2 whitespace-nowrap"
              >
                <span>Post Property</span>
                <span className="px-1.5 py-0.5 rounded-md bg-teal-700 text-white text-[10px] font-extrabold tracking-wide uppercase">
                  FREE
                </span>
              </Link>
            </div>
          </div>

          {/* Bottom Row: Main Search & Filter Bar */}
          <div className="p-2.5 sm:p-3 flex flex-col md:flex-row items-stretch md:items-center gap-2 md:gap-0">
            {/* Left Dropdown: Property Type */}
            <div className="md:w-48 shrink-0 flex items-center gap-2 px-3 py-2 md:border-r md:border-slate-200 bg-slate-50 md:bg-transparent rounded-xl md:rounded-none">
              <HomeIcon className="w-4 h-4 text-teal-700 shrink-0" />
              <select
                value={filters.propertyType}
                onChange={(e) => {
                  const nextType = e.target.value;
                  const typeToAllowedCategory = {
                    Flat: 'Residential',
                    Villa: 'Residential',
                    Office: 'Commercial',
                    Shop: 'Commercial',
                    Land: 'Plot',
                  };
                  const expectedCategory = typeToAllowedCategory[nextType];
                  const nextCategory =
                    expectedCategory &&
                    filters.category !== 'All' &&
                    filters.category !== expectedCategory
                      ? expectedCategory
                      : filters.category;
                  const updated = { ...filters, propertyType: nextType, category: nextCategory };
                  setFilters(updated);
                  sessionStorage.setItem('home_filters', JSON.stringify(updated));
                  fetchProperties(updated, true);
                }}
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
                aria-label="Search city, locality, or project"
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
                      ? 'border-teal-600 bg-teal-50 text-teal-800'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <IndianRupee className="w-3.5 h-3.5 text-teal-700" />
                  <span>Budget &amp; Seller</span>
                  {extraFilterCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-teal-700 text-white text-[10px] font-bold">
                      {extraFilterCount}
                    </span>
                  )}
                  <ChevronDown className="w-3.5 h-3.5 opacity-70" />
                </button>

                {budgetPopoverOpen && (
                  <div className="absolute left-0 md:left-auto md:right-0 mt-2 w-72 sm:w-80 max-w-[calc(100vw-3.25rem)] bg-white rounded-2xl border border-slate-200 shadow-2xl p-4 z-30 space-y-4">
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
                          className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-800 focus:outline-none focus:bg-white focus:border-teal-600"
                        />
                        <input
                          type="number"
                          min="0"
                          value={filters.maxPrice}
                          onChange={(e) => handleFilterChange('maxPrice', e.target.value, false)}
                          placeholder="Max ₹"
                          className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-800 focus:outline-none focus:bg-white focus:border-teal-600"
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

                    <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => {
                          handleReset();
                          setBudgetPopoverOpen(false);
                        }}
                        className="text-xs font-semibold text-slate-500 hover:text-teal-700"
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
                        className="px-3.5 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold"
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
                  className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 hover:text-teal-700 transition-colors shrink-0"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}

              <button
                type="submit"
                className="flex-1 md:flex-initial inline-flex items-center justify-center gap-2 bg-teal-700 hover:bg-teal-800 text-white font-semibold text-xs sm:text-sm px-6 py-2.5 rounded-xl shadow-sm hover:shadow transition-all"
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
              className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-700"
            >
              <span>Post Property</span>
              <span className="px-1.5 py-0.5 rounded-md bg-teal-700 text-white text-[10px] font-extrabold uppercase">
                FREE
              </span>
            </Link>
          </div>
        </form>
      </div>

      {/* Compact Curated Collections Photo Cards */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div className="flex items-center justify-between mb-2.5">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
            Explore Curated Collections
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleReset}
              className="text-xs font-semibold text-teal-700 hover:text-teal-800 transition-colors"
            >
              Show All
            </button>
          )}
        </div>

        <div className="flex sm:grid sm:grid-cols-3 lg:grid-cols-5 gap-3 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden pb-1">
          {CURATED_COLLECTIONS.map((col) => {
            const isColActive =
              filters.sellerType === col.patch.sellerType &&
              filters.category === col.patch.category &&
              filters.propertyType === col.patch.propertyType &&
              filters.listingType === col.patch.listingType;

            return (
              <button
                key={col.id}
                type="button"
                onClick={() => {
                  const updated = { ...INITIAL_FILTERS, sort: filters.sort, ...col.patch };
                  setFilters(updated);
                  sessionStorage.setItem('home_filters', JSON.stringify(updated));
                  fetchProperties(updated, true);
                }}
                className={`group relative h-20 sm:h-24 min-w-[165px] sm:min-w-0 rounded-xl overflow-hidden text-left border transition-all shrink-0 ${
                  isColActive
                    ? 'border-teal-600 ring-2 ring-teal-600/80 shadow-md'
                    : 'border-slate-200 hover:border-teal-500 shadow-sm hover:shadow-md'
                }`}
              >
                <img
                  src={optimizeImageUrl(col.image, 320, 65)}
                  alt={col.label}
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 w-full h-full object-cover brightness-105 group-hover:scale-105 transition-transform duration-300"
                />
                <div
                  className={`absolute inset-0 transition-colors ${
                    isColActive
                      ? 'bg-gradient-to-t from-teal-950/90 via-teal-950/55 to-slate-900/20'
                      : 'bg-gradient-to-t from-slate-950/85 via-slate-950/45 to-slate-900/15 group-hover:from-slate-950/80'
                  }`}
                />
                <div className="relative z-10 h-full p-3 flex flex-col justify-between">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300 drop-shadow-sm">
                      {col.tagline}
                    </span>
                    {isColActive && (
                      <span className="w-2 h-2 rounded-full bg-teal-400 ring-2 ring-white/80 shrink-0" />
                    )}
                  </div>
                  <span className="font-heading text-xs sm:text-sm font-extrabold text-white leading-tight drop-shadow">
                    {col.label}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Content: Collapsible Filter Sidebar + Property Grid */}
      <main
        ref={listingsRef}
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 scroll-mt-20"
      >
        {/* Top Marketplace Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="font-heading text-2xl font-extrabold text-slate-900">
                Curated Properties
              </h2>
              {!loading && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-teal-50 text-teal-800 border border-teal-200">
                  {properties.length} {properties.length === 1 ? 'Property' : 'Properties'}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Refine by listing type, category, seller role, or budget range
            </p>
            {hasActiveFilters && (
              <div className="flex flex-wrap items-center gap-1.5 mt-2">
                {filters.listingType !== 'All' && (
                  <span className="px-2 py-0.5 rounded-md bg-slate-900 text-amber-300 text-[11px] font-semibold">
                    {filters.listingType === 'Sale' ? 'Buy' : 'Rent'}
                  </span>
                )}
                {filters.category !== 'All' && (
                  <span className="px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-200 text-[11px] font-semibold">
                    {filters.category}
                  </span>
                )}
                {filters.propertyType !== 'All' && (
                  <span className="px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-200 text-[11px] font-semibold">
                    {filters.propertyType}
                  </span>
                )}
                {filters.sellerType !== 'All' && (
                  <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-semibold">
                    {filters.sellerType}
                  </span>
                )}
                {(filters.search || filters.location) && (
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-semibold">
                    “{filters.search || filters.location}”
                  </span>
                )}
                {(filters.minPrice || filters.maxPrice) && (
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-semibold">
                    Budget: {filters.minPrice ? `₹${Number(filters.minPrice).toLocaleString('en-IN')}` : 'Any'} –{' '}
                    {filters.maxPrice ? `₹${Number(filters.maxPrice).toLocaleString('en-IN')}` : 'Any'}
                  </span>
                )}
                <button
                  type="button"
                  onClick={handleReset}
                  className="ml-1 text-[11px] font-bold text-teal-700 hover:text-teal-800 underline"
                >
                  Clear
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <select
              value={filters.sort}
              onChange={(e) => handleFilterChange('sort', e.target.value, true)}
              aria-label="Sort properties"
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 shadow-sm focus:outline-none focus:border-teal-600"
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
              <SlidersHorizontal className="w-3.5 h-3.5 text-teal-700" />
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
                  <SlidersHorizontal className="w-4 h-4 text-teal-700" />
                  Filters
                </h3>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800"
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
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 text-xs font-medium focus:outline-none focus:bg-white focus:border-teal-600"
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
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50/70 text-xs font-medium focus:outline-none focus:bg-white focus:border-teal-600"
                  />
                  <input
                    type="number"
                    min="0"
                    value={filters.maxPrice}
                    onChange={(e) => handleFilterChange('maxPrice', e.target.value, false)}
                    onKeyDown={(e) => e.key === 'Enter' && fetchProperties(filters, true)}
                    placeholder="Max ₹"
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50/70 text-xs font-medium focus:outline-none focus:bg-white focus:border-teal-600"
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
                className="w-full py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold shadow-sm transition-colors"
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
                <div className="w-16 h-16 mx-auto rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center">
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
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold transition-colors"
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
                {properties.map((property, idx) => (
                  <PropertyCard key={property._id} property={property} index={idx} />
                ))}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Dark-Slate Seller & Partner CTA Strip Above Footer */}
      <section className="bg-slate-900 border-t border-slate-800 text-white mt-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-800 border border-slate-700 text-[11px] font-bold uppercase tracking-wider text-amber-400">
              <Sparkles className="w-3.5 h-3.5" />
              Partner With PropVista
            </span>
            <h3 className="font-heading text-xl sm:text-2xl font-extrabold tracking-tight">
              Are You a Homeowner, Agency, Channel Partner, or Builder?
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              List verified residential or commercial properties, manage team sub-agents, or
              co-sell builder projects using your official Channel Partner referral link.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              to={user ? '/dashboard' : '/register'}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-teal-700 hover:bg-teal-600 text-white text-xs sm:text-sm font-bold shadow-md transition-colors"
            >
              <span>{user ? 'Open Workspace Dashboard' : 'List or Co-Sell Property'}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/services"
              className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-300 text-xs sm:text-sm font-semibold transition-colors"
            >
              Explore Partner Programs
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
