import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowLeftRight,
  Award,
  Bath,
  BedDouble,
  Briefcase,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Globe,
  Images,
  Languages,
  Mail,
  MapPin,
  Maximize2,
  MessageCircle,
  MessageSquare,
  Phone,
  Send,
  Share2,
  ShieldCheck,
  Star,
  UserCheck,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import PropertyCard from '../components/PropertyCard';
import { useAuth } from '../context/AuthContext';
import { useCompare } from '../context/CompareContext';
import {
  VISIT_TIME_SLOTS,
  formatPrice,
  getPropertySellerLabel,
  getRoleBadgeClass,
  getStatusBadgeClass,
  optimizeImageUrl,
} from '../utils/formatters';
import {
  fetchPropertyDetailBundle,
  findPropertyInListCache,
  getCached,
  invalidateCachePrefix,
  setCached,
} from '../utils/dataCache';
import { useRealtimeEvent } from '../context/RealtimeContext';

export default function PropertyDetail() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isSelected, toggleCompare, ensureIncludedForCompare } = useCompare();

  // Capture & persist Channel Partner referral code (?partner=CP-PV-XXXX) per property
  const urlPartner = (searchParams.get('partner') || '').trim().toUpperCase();
  const [referralPartnerCode, setReferralPartnerCode] = useState(() => {
    if (urlPartner) return urlPartner;
    try {
      return sessionStorage.getItem(`propvista_referral_${id}`) || '';
    } catch {
      return '';
    }
  });

  useEffect(() => {
    if (urlPartner) {
      setReferralPartnerCode(urlPartner);
      try {
        sessionStorage.setItem(`propvista_referral_${id}`, urlPartner);
      } catch {
        // Ignore storage errors
      }
    } else {
      try {
        setReferralPartnerCode(sessionStorage.getItem(`propvista_referral_${id}`) || '');
      } catch {
        setReferralPartnerCode('');
      }
    }
  }, [id, urlPartner]);

  const initialProp =
    getCached(`property:detail:${id}`) || findPropertyInListCache(id) || null;
  const initialReviews = getCached(`property:reviews:${id}`) || [];
  const initialRelated = getCached(`property:related:${id}`) || [];
  const initialAuthExtras = user?._id
    ? getCached(`user:${user._id}:property-auth:${id}`)
    : null;

  const [property, setProperty] = useState(initialProp);
  const [reviews, setReviews] = useState(initialReviews);
  const [relatedProperties, setRelatedProperties] = useState(initialRelated);
  const [eligibility, setEligibility] = useState(
    initialAuthExtras?.eligibility || {
      canReview: false,
      hasCompletedVisit: false,
      alreadyReviewed: false,
      completedVisitId: null,
    }
  );
  const [loading, setLoading] = useState(!initialProp);

  // Active Carousel Slide & Lightbox Modal state
  const [activeSlide, setActiveSlide] = useState(0);
  const [modalImageIdx, setModalImageIdx] = useState(null);
  const [shareMenuOpen, setShareMenuOpen] = useState(false);
  const shareMenuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (shareMenuRef.current && !shareMenuRef.current.contains(e.target)) {
        setShareMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Right Sticky Action Card Tab ('visit' | 'inquiry')
  const [actionTab, setActionTab] = useState('visit');

  // Forms state
  const [inquiry, setInquiry] = useState({
    message: '',
    budget: initialProp?.price ? String(initialProp.price) : '',
  });
  const [submittingLead, setSubmittingLead] = useState(false);
  const [myInquiries, setMyInquiries] = useState(initialAuthExtras?.myInquiries || []);
  const [replyTexts, setReplyTexts] = useState({});
  const [sendingReplyId, setSendingReplyId] = useState(null);

  const todayStr = new Date().toISOString().split('T')[0];
  const [visitForm, setVisitForm] = useState({
    visitDate: todayStr,
    timeSlot: VISIT_TIME_SLOTS[0],
    buyerNotes: '',
  });
  const [submittingVisit, setSubmittingVisit] = useState(false);
  const [activeVisit, setActiveVisit] = useState(initialAuthExtras?.activeVisit || null);
  const [bookedSlots, setBookedSlots] = useState([]);

  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' });
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadPropertyDetails = async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const publicPromise = fetchPropertyDetailBundle(api, id);
      let authPromise = null;

      if (user) {
        const myReqPromise = api
          .get(`/leads/property/${id}/my`)
          .catch(() => ({ data: { leads: [] } }));
        if (user.role === 'Buyer') {
          authPromise = Promise.all([
            api.get(`/reviews/eligibility/${id}`),
            api.get(`/visits/my-active/${id}`),
            myReqPromise,
          ]);
        } else {
          authPromise = myReqPromise;
        }
      }

      const {
        property: propData,
        reviews: revData,
        relatedProperties: relData,
      } = await publicPromise;

      setProperty(propData);
      setReviews(revData || []);
      setRelatedProperties(relData || []);
      setInquiry((prev) => ({
        ...prev,
        budget: prev.budget || String(propData.price || ''),
      }));
      setLoading(false);

      if (user && authPromise) {
        if (user.role === 'Buyer') {
          const [eligRes, activeVisitRes, myInqRes] = await authPromise;
          const nextElig = eligRes.data;
          const nextVisit = activeVisitRes.data.activeVisit || null;
          const nextInq = myInqRes.data.leads || [];
          setEligibility(nextElig);
          setActiveVisit(nextVisit);
          setMyInquiries(nextInq);
          setCached(`user:${user._id}:property-auth:${id}`, {
            eligibility: nextElig,
            activeVisit: nextVisit,
            myInquiries: nextInq,
          });
        } else {
          const myInqRes = await authPromise;
          const nextInq = myInqRes.data.leads || [];
          setActiveVisit(null);
          setMyInquiries(nextInq);
          setCached(`user:${user._id}:property-auth:${id}`, {
            eligibility: {
              canReview: false,
              hasCompletedVisit: false,
              alreadyReviewed: false,
              completedVisitId: null,
            },
            activeVisit: null,
            myInquiries: nextInq,
          });
        }
      } else {
        setActiveVisit(null);
        setMyInquiries([]);
      }
    } catch (error) {
      if (!silent) {
        toast.error(error.response?.data?.message || 'Unable to load property details');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setActiveSlide(0);
    setModalImageIdx(null);

    const cachedProp =
      getCached(`property:detail:${id}`) || findPropertyInListCache(id) || null;
    const cachedRevs = getCached(`property:reviews:${id}`) || [];
    const cachedRel = getCached(`property:related:${id}`) || [];
    const cachedAuth = user?._id
      ? getCached(`user:${user._id}:property-auth:${id}`)
      : null;

    if (cachedProp) {
      setProperty(cachedProp);
      setReviews(cachedRevs);
      setRelatedProperties(cachedRel);
      setInquiry((prev) => ({
        ...prev,
        budget: cachedProp.price ? String(cachedProp.price) : prev.budget,
      }));
      if (cachedAuth) {
        setEligibility(
          cachedAuth.eligibility || {
            canReview: false,
            hasCompletedVisit: false,
            alreadyReviewed: false,
            completedVisitId: null,
          }
        );
        setActiveVisit(cachedAuth.activeVisit || null);
        setMyInquiries(cachedAuth.myInquiries || []);
      }
      setLoading(false);
    }

    loadPropertyDetails({ silent: Boolean(cachedProp) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, user?._id]);

  const fetchBookedSlots = async (targetDate = visitForm.visitDate) => {
    if (!user || user.role !== 'Buyer' || !targetDate || !id) {
      setBookedSlots([]);
      return;
    }
    try {
      const { data } = await api.get(`/visits/booked-slots/${id}`, {
        params: { date: targetDate },
      });
      const taken = Array.isArray(data.bookedSlots) ? data.bookedSlots : [];
      setBookedSlots(taken);
      setVisitForm((prev) => {
        if (!taken.includes(prev.timeSlot)) return prev;
        const firstAvailable = VISIT_TIME_SLOTS.find((s) => !taken.includes(s)) || '';
        return { ...prev, timeSlot: firstAvailable };
      });
    } catch {
      // Ignore transient slot-availability errors; backend still enforces on submit
    }
  };

  useEffect(() => {
    if (user?.role === 'Buyer' && visitForm.visitDate) {
      fetchBookedSlots(visitForm.visitDate);
    } else {
      setBookedSlots([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, user?._id, user?.role, visitForm.visitDate]);

  useRealtimeEvent(({ type, payload = {} }) => {
    const sameProperty = !payload.propertyId || String(payload.propertyId) === String(id);
    if (type === 'property:deleted' && sameProperty) {
      setProperty(null);
      return;
    }
    if (
      (type === 'visit:updated' || type === 'visit:slots_updated') &&
      sameProperty &&
      user?.role === 'Buyer'
    ) {
      fetchBookedSlots(visitForm.visitDate);
    }
    if (
      (sameProperty &&
        [
          'property:updated',
          'property:approval_updated',
          'review:created',
          'lead:updated',
          'visit:updated',
        ].includes(type)) ||
      type === 'profile:updated'
    ) {
      loadPropertyDetails({ silent: true });
    }
  });

  const handleSendInquiry = async (e) => {
    e.preventDefault();
    if (!inquiry.message.trim() || !inquiry.budget) {
      toast.error('Please enter your budget and inquiry message');
      return;
    }
    setSubmittingLead(true);
    try {
      const { data } = await api.post('/leads', {
        propertyId: property._id,
        message: inquiry.message,
        budget: Number(inquiry.budget),
        ...(referralPartnerCode ? { partnerCode: referralPartnerCode } : {}),
      });
      toast.success(data.message);
      if (data.lead) {
        setMyInquiries((prev) => [data.lead, ...prev]);
      }
      if (user?._id) invalidateCachePrefix(`user:${user._id}:`);
      setInquiry({ message: '', budget: String(property.price) });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to submit inquiry');
    } finally {
      setSubmittingLead(false);
    }
  };

  const handleReplyOnProperty = async (e, leadId) => {
    e.preventDefault();
    const text = (replyTexts[leadId] || '').trim();
    if (!text) {
      toast.error('Please enter a message');
      return;
    }
    setSendingReplyId(leadId);
    try {
      const { data } = await api.post(`/leads/${leadId}/reply`, { text });
      setMyInquiries((prev) => prev.map((l) => (l._id === leadId ? data.lead : l)));
      if (user?._id) invalidateCachePrefix(`user:${user._id}:`);
      setReplyTexts((prev) => ({ ...prev, [leadId]: '' }));
      toast.success('Reply sent to property owner');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to send reply');
    } finally {
      setSendingReplyId(null);
    }
  };

  const handleScheduleVisit = async (e) => {
    e.preventDefault();
    if (!visitForm.visitDate || !visitForm.timeSlot) {
      toast.error('Select both date and an available time slot');
      return;
    }
    if (bookedSlots.includes(visitForm.timeSlot)) {
      toast.error('Selected time slot is already full. Please choose another slot.');
      return;
    }
    setSubmittingVisit(true);
    try {
      const { data } = await api.post('/visits', {
        propertyId: property._id,
        ...visitForm,
        ...(referralPartnerCode ? { partnerCode: referralPartnerCode } : {}),
      });
      toast.success(data.message);
      setActiveVisit(data.visit);
      if (user?._id) invalidateCachePrefix(`user:${user._id}:`);
      setVisitForm({ visitDate: todayStr, timeSlot: VISIT_TIME_SLOTS[0], buyerNotes: '' });
      fetchBookedSlots(todayStr);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to request site visit');
      if (error.response?.status === 409) {
        fetchBookedSlots(visitForm.visitDate);
      }
    } finally {
      setSubmittingVisit(false);
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!reviewForm.comment.trim()) {
      toast.error('Please write a review comment');
      return;
    }
    setSubmittingReview(true);
    try {
      const { data } = await api.post('/reviews', {
        propertyId: property._id,
        visitId: eligibility.completedVisitId,
        rating: reviewForm.rating,
        comment: reviewForm.comment,
      });
      toast.success(data.message);
      setReviewForm({ rating: 5, comment: '' });
      invalidateCachePrefix(`property:reviews:${id}`);
      invalidateCachePrefix(`property:detail:${id}`);
      invalidateCachePrefix('properties:list:');
      if (user?._id) invalidateCachePrefix(`user:${user._id}:`);
      loadPropertyDetails({ silent: true });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to submit review');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 flex justify-center">
        <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
      </div>
    );
  }

  if (!property) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h2 className="font-heading text-2xl font-bold text-slate-900">Property Not Available</h2>
        <p className="text-slate-500 mt-2">
          This listing may have been removed or is awaiting admin approval.
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 mt-6 px-5 py-2.5 rounded-xl bg-indigo-600 text-white font-semibold text-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Marketplace
        </Link>
      </div>
    );
  }

  const images = property.images?.length
    ? property.images
    : ['https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&fm=webp&q=75'];

  const safeSlide = activeSlide < images.length ? activeSlide : 0;
  const pricePerSqFt =
    Number(property.price) > 0 && Number(property.areaSqFt) > 0
      ? Math.round(Number(property.price) / Number(property.areaSqFt))
      : null;
  const contactPerson = property.assignedAgentId || property.sellerId;
  const isOwnProperty = Boolean(
    user &&
      (property.sellerId?._id === user._id ||
        property.sellerId === user._id ||
        property.agencyId?._id === user._id ||
        property.assignedAgentId?._id === user._id)
  );

  // Compute rating breakdown (5 down to 1)
  const ratingCounts = [5, 4, 3, 2, 1].map((star) => {
    const count = reviews.filter((r) => Math.round(r.rating) === star).length;
    const pct = reviews.length > 0 ? Math.round((count / reviews.length) * 100) : 0;
    return { star, count, pct };
  });

  // Shareable URL & Formatted Summary for WhatsApp / Web Share / Copy Link
  const shareUrl = `${window.location.origin}/properties/${property._id}${
    referralPartnerCode ? `?partner=${encodeURIComponent(referralPartnerCode)}` : ''
  }`;
  const shareSummary = `Check out this property on PropVista:\n*${property.title}*\nPrice: ${formatPrice(
    property.price,
    property.listingType
  )}\nLocation: ${property.location?.area}, ${property.location?.city}\n\nView property: ${shareUrl}`;
  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(shareSummary)}`;
  const emailShareUrl = `mailto:?subject=${encodeURIComponent(
    `Check out this property: ${property.title}`
  )}&body=${encodeURIComponent(shareSummary.replace(/\*/g, ''))}`;

  const handleCopyPropertyLink = async () => {
    try {
      await navigator.clipboard?.writeText(shareUrl);
      toast.success('Property link copied! Ready to share.');
    } catch {
      toast.error('Unable to copy link automatically');
    }
    setShareMenuOpen(false);
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: property.title,
          text: `${property.title} (${formatPrice(
            property.price,
            property.listingType
          )}) in ${property.location?.area}, ${property.location?.city}`,
          url: shareUrl,
        });
        setShareMenuOpen(false);
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }
    handleCopyPropertyLink();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Breadcrumb & Badges */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-teal-700 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Home
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => toggleCompare(property)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${
              isSelected(property._id)
                ? 'bg-teal-700 text-white border-teal-700 shadow-sm'
                : 'bg-white text-slate-700 border-slate-200 hover:border-teal-400 hover:text-teal-700'
            }`}
          >
            {isSelected(property._id) ? (
              <Check className="w-3.5 h-3.5" />
            ) : (
              <ArrowLeftRight className="w-3.5 h-3.5" />
            )}
            {isSelected(property._id) ? 'Selected to Compare' : 'Select to Compare'}
          </button>

          <button
            type="button"
            onClick={() => {
              ensureIncludedForCompare(property);
              navigate('/compare');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-slate-950 hover:bg-slate-800 text-white shadow-sm transition-colors"
          >
            <ArrowLeftRight className="w-3.5 h-3.5 text-amber-400" />
            Compare With Another
          </button>

          {/* Share Property Menu Button */}
          <div className="relative" ref={shareMenuRef}>
            <button
              type="button"
              onClick={() => setShareMenuOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-white hover:bg-teal-50 text-slate-700 hover:text-teal-700 border border-slate-200 hover:border-teal-300 shadow-sm transition-colors"
              aria-expanded={shareMenuOpen}
            >
              <Share2 className="w-3.5 h-3.5 text-teal-700" />
              Share
            </button>

            {shareMenuOpen && (
              <div className="absolute left-0 sm:left-auto sm:right-0 mt-2 w-56 rounded-2xl bg-white border border-slate-200 shadow-xl p-2 z-30 space-y-1">
                <a
                  href={whatsappShareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setShareMenuOpen(false)}
                  className="flex items-center gap-2.5 w-full px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-800 transition-colors"
                >
                  <MessageCircle className="w-4 h-4 text-emerald-600" />
                  Share on WhatsApp
                </a>

                <button
                  type="button"
                  onClick={handleCopyPropertyLink}
                  className="flex items-center gap-2.5 w-full px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-teal-50 hover:text-teal-700 transition-colors text-left"
                >
                  <Copy className="w-4 h-4 text-teal-700" />
                  Copy Property Link
                </button>

                {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
                  <button
                    type="button"
                    onClick={handleNativeShare}
                    className="flex items-center gap-2.5 w-full px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-teal-50 hover:text-teal-700 transition-colors text-left"
                  >
                    <Share2 className="w-4 h-4 text-teal-700" />
                    Share via Other Apps
                  </button>
                )}

                <a
                  href={emailShareUrl}
                  onClick={() => setShareMenuOpen(false)}
                  className="flex items-center gap-2.5 w-full px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  <Mail className="w-4 h-4 text-slate-500" />
                  Share via Email
                </a>
              </div>
            )}
          </div>

          <span
            className={`px-3 py-1 rounded-full text-xs font-bold border ${getStatusBadgeClass(
              property.approvalStatus
            )}`}
          >
            {property.approvalStatus} Listing
          </span>
          <span
            className={`px-3 py-1 rounded-full text-xs font-bold border ${getRoleBadgeClass(
              getPropertySellerLabel(property)
            )}`}
          >
            {getPropertySellerLabel(property)}
          </span>
        </div>
      </div>

      {/* Compact Bento Gallery + Side-Scrolling Carousel */}
      <div className="rounded-3xl overflow-hidden border border-slate-200/90 shadow-sm bg-slate-950 p-1.5 sm:p-2">
        <div
          className={`grid gap-2 ${
            images.length > 1 ? 'grid-cols-1 lg:grid-cols-12' : 'grid-cols-1'
          }`}
        >
          {/* Main Carousel */}
          <div
            className={`relative rounded-2xl overflow-hidden bg-slate-900 ${
              images.length > 1 ? 'lg:col-span-8' : ''
            } h-52 sm:h-64 md:h-[310px]`}
          >
            <div
              className="flex h-full w-full transition-transform duration-500 ease-out"
              style={{ transform: `translateX(-${safeSlide * 100}%)` }}
            >
              {images.map((imgUrl, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setModalImageIdx(idx)}
                  className="w-full h-full shrink-0 grow-0 basis-full relative group cursor-zoom-in"
                  aria-label={`View photo ${idx + 1} full screen`}
                >
                  <img
                    src={optimizeImageUrl(imgUrl, 800)}
                    alt={`${property.title} photo ${idx + 1}`}
                    loading={idx === 0 ? 'eager' : 'lazy'}
                    fetchpriority={idx === 0 ? 'high' : undefined}
                    decoding="async"
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent pointer-events-none" />
                </button>
              ))}
            </div>

            {/* Top-Left Listing Badges */}
            <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 pointer-events-none">
              <span
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold shadow ${
                  property.listingType === 'Sale'
                    ? 'bg-slate-950 text-amber-300 border border-slate-700/80'
                    : 'bg-teal-700 text-white'
                }`}
              >
                For {property.listingType}
              </span>
              <span className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white/95 text-slate-900 shadow">
                {property.category} • {property.propertyType}
              </span>
            </div>

            {/* Left / Right Side-Scroll Arrows (when >1 image) */}
            {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => setActiveSlide((safeSlide - 1 + images.length) % images.length)}
                  className="absolute left-2.5 sm:left-3 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/90 hover:bg-white text-slate-900 flex items-center justify-center shadow-lg transition-all"
                  aria-label="Previous photo"
                >
                  <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSlide((safeSlide + 1) % images.length)}
                  className="absolute right-2.5 sm:right-3 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/90 hover:bg-white text-slate-900 flex items-center justify-center shadow-lg transition-all"
                  aria-label="Next photo"
                >
                  <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
              </>
            )}

            {/* Bottom Dots */}
            {images.length > 1 && (
              <div className="absolute bottom-11 sm:bottom-3.5 left-1/2 -translate-x-1/2 flex items-center bg-slate-950/60 backdrop-blur-sm px-1 rounded-full">
                {images.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveSlide(idx)}
                    className="group/dot p-2 min-w-[24px] min-h-[24px] flex items-center justify-center"
                    aria-label={`Go to photo ${idx + 1}`}
                  >
                    <span
                      className={`h-1.5 rounded-full transition-all ${
                        safeSlide === idx
                          ? 'w-4 bg-amber-300'
                          : 'w-1.5 bg-white/50 group-hover/dot:bg-white/80'
                      }`}
                    />
                  </button>
                ))}
              </div>
            )}

            {/* Bottom-Left Price Overlay (matches PropertyCard style) */}
            <div className="absolute bottom-3 left-3 sm:left-4 flex items-baseline gap-2 pointer-events-none">
              <p className="font-heading text-xl sm:text-2xl font-extrabold text-white tracking-tight drop-shadow-md">
                {formatPrice(property.price, property.listingType)}
              </p>
              {pricePerSqFt && (
                <span className="text-[10px] sm:text-[11px] font-semibold text-slate-100 bg-slate-950/65 backdrop-blur-sm px-2 py-0.5 rounded-md border border-white/15">
                  ₹{pricePerSqFt.toLocaleString('en-IN')}/sq.ft
                </span>
              )}
            </div>

            {/* Bottom-Right Fullscreen Trigger + Slide Count */}
            <button
              type="button"
              onClick={() => setModalImageIdx(safeSlide)}
              className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/95 hover:bg-white text-slate-900 text-[11px] sm:text-xs font-bold shadow-lg border border-slate-200 transition-all"
            >
              <Images className="w-3.5 h-3.5 text-teal-700" />
              {safeSlide + 1} / {images.length} View Photos
            </button>
          </div>

          {/* Desktop Right Bento Preview Thumbnails (when >1 image) */}
          {images.length > 1 && (
            <div
              className={`hidden lg:grid lg:col-span-4 gap-2 h-[310px] ${
                images.length >= 3 ? 'grid-rows-2' : 'grid-rows-1'
              }`}
            >
              {images.slice(1, 3).map((thumbUrl, tIdx) => {
                const realIdx = tIdx + 1;
                const isLastPreviewWithMore = tIdx === 1 && images.length > 3;
                const isCurrent = safeSlide === realIdx;
                return (
                  <button
                    key={realIdx}
                    type="button"
                    onClick={() =>
                      isLastPreviewWithMore ? setModalImageIdx(realIdx) : setActiveSlide(realIdx)
                    }
                    className={`relative rounded-2xl overflow-hidden group text-left border-2 transition-all ${
                      isCurrent ? 'border-amber-400' : 'border-transparent hover:border-teal-500'
                    }`}
                    aria-label={`Preview photo ${realIdx + 1}`}
                  >
                    <img
                      src={optimizeImageUrl(thumbUrl, 400)}
                      alt={`${property.title} preview ${realIdx + 1}`}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-slate-950/20 group-hover:bg-slate-950/10 transition-colors" />
                    {isLastPreviewWithMore && (
                      <div className="absolute inset-0 bg-slate-950/55 backdrop-blur-[1px] flex flex-col items-center justify-center text-white">
                        <Images className="w-5 h-5 text-amber-300 mb-1" />
                        <span className="text-xs font-extrabold tracking-wide">
                          +{images.length - 2} More Photos
                        </span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Mobile/Tablet Compact Thumbnail Strip */}
        {images.length > 1 && (
          <div className="flex lg:hidden items-center gap-2 pt-2 px-0.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {images.map((thumbUrl, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setActiveSlide(idx)}
                className={`relative w-14 h-11 rounded-xl overflow-hidden shrink-0 border-2 transition-all ${
                  safeSlide === idx
                    ? 'border-amber-400 scale-[1.03]'
                    : 'border-slate-800 opacity-75 hover:opacity-100'
                }`}
                aria-label={`Select photo ${idx + 1}`}
              >
                <img
                  src={optimizeImageUrl(thumbUrl, 400)}
                  alt={`${property.title} thumbnail ${idx + 1}`}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Main Details + Sticky Right Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left 7 Columns */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm space-y-6">
            <div>
              <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-900">
                {property.title}
              </h1>
              <p className="mt-2 flex items-center gap-1.5 text-sm font-medium text-slate-600">
                <MapPin className="w-4 h-4 text-amber-600 shrink-0" />
                {property.location?.address ? `${property.location.address}, ` : ''}
                {property.location?.area}, {property.location?.city}
              </p>
            </div>

            {/* Key Specs */}
            <div className="grid grid-cols-3 gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <BedDouble className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-slate-500">Bedrooms</p>
                  <p className="text-sm font-extrabold text-slate-900">
                    {property.bedrooms || 'N/A'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <Bath className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-slate-500">Bathrooms</p>
                  <p className="text-sm font-extrabold text-slate-900">
                    {property.bathrooms || 'N/A'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <Maximize2 className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-slate-500">Area</p>
                  <p className="text-sm font-extrabold text-slate-900">
                    {property.areaSqFt ? `${property.areaSqFt} sq.ft` : 'N/A'}
                  </p>
                </div>
              </div>
            </div>

            <div>
              <h2 className="font-heading text-base font-bold text-slate-900 mb-2">
                About This Property
              </h2>
              <p className="text-sm leading-relaxed text-slate-600 whitespace-pre-line">
                {property.description}
              </p>
            </div>

            {property.keyHighlights?.length > 0 && (
              <div className="pt-2 border-t border-slate-100">
                <h2 className="font-heading text-base font-bold text-slate-900 mb-3 flex items-center gap-2">
                  <span className="w-1.5 h-5 rounded-full bg-amber-500 inline-block" />
                  Key Highlights
                </h2>
                <ul className="space-y-2.5 pl-1">
                  {property.keyHighlights.map((point, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-3 text-sm text-slate-700 leading-relaxed"
                    >
                      <span
                        className="w-2 h-2 rounded-full bg-indigo-600 ring-4 ring-indigo-50 shrink-0 mt-2"
                        aria-hidden="true"
                      />
                      <span className="font-medium text-slate-800">{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {property.amenities?.length > 0 && (
              <div>
                <h2 className="font-heading text-base font-bold text-slate-900 mb-3">
                  Amenities
                </h2>
                <div className="flex flex-wrap gap-2">
                  {property.amenities.map((amenity, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200/80 text-xs font-semibold"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      {amenity}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Verified Reviews Section with Rating Breakdown Bar */}
          <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-heading text-xl font-extrabold text-slate-900">
                  Verified Visitor Reviews
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Submitted exclusively by buyers who completed an in-person site visit.
                </p>
              </div>
              <div className="px-4 py-2 rounded-2xl bg-amber-50 border border-amber-200/80 flex items-center gap-2">
                <Star className="w-5 h-5 fill-amber-400 text-amber-500" />
                <div>
                  <p className="text-base font-extrabold text-slate-900 leading-none">
                    {property.reviewCount > 0 ? property.averageRating : 'New'}
                    {property.reviewCount > 0 && (
                      <span className="text-xs font-semibold text-slate-500"> / 5</span>
                    )}
                  </p>
                  <p className="text-[11px] font-semibold text-amber-800">
                    {property.reviewCount} {property.reviewCount === 1 ? 'review' : 'reviews'}
                  </p>
                </div>
              </div>
            </div>

            {/* Rating Breakdown Bars */}
            {reviews.length > 0 && (
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                {ratingCounts.map((row) => (
                  <div key={row.star} className="flex items-center gap-3 text-xs">
                    <span className="w-10 font-bold text-slate-700 flex items-center gap-1">
                      {row.star}
                      <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                    </span>
                    <div className="flex-1 h-2 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-amber-500 transition-all duration-500"
                        style={{ width: `${row.pct}%` }}
                      />
                    </div>
                    <span className="w-10 text-right font-semibold text-slate-500">
                      {row.count}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Write a Review Form */}
            {user?.role === 'Buyer' && (
              <div className="p-4 rounded-2xl border bg-slate-50/80 border-slate-200/80">
                {eligibility.canReview ? (
                  <form onSubmit={handleSubmitReview} className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-emerald-800 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        Site Visit Completed — Write Your Review
                      </h3>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setReviewForm({ ...reviewForm, rating: star })}
                            className="p-0.5"
                          >
                            <Star
                              className={`w-5 h-5 ${
                                star <= reviewForm.rating
                                  ? 'text-amber-500 fill-amber-400'
                                  : 'text-slate-300'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                    <textarea
                      rows="3"
                      value={reviewForm.comment}
                      onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                      placeholder="Share your experience from the site visit..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                      required
                    />
                    <button
                      type="submit"
                      disabled={submittingReview}
                      className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold disabled:opacity-60 transition-colors"
                    >
                      {submittingReview ? 'Submitting...' : 'Post Verified Review'}
                    </button>
                  </form>
                ) : eligibility.alreadyReviewed ? (
                  <p className="text-xs font-semibold text-indigo-700">
                    You have already submitted a verified review for this property.
                  </p>
                ) : (
                  <p className="text-xs font-medium text-slate-600">
                    Schedule and complete a site visit for this property to unlock verified review
                    submission.
                  </p>
                )}
              </div>
            )}

            {/* Existing Reviews */}
            {reviews.length === 0 ? (
              <p className="text-sm text-slate-500 py-4 text-center">
                No verified reviews yet for this property.
              </p>
            ) : (
              <div className="space-y-4">
                {reviews.map((rev) => (
                  <div
                    key={rev._id}
                    className="p-4 rounded-2xl border border-slate-200/80 bg-slate-50/50 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-full bg-[#1E1B4B] text-white font-bold text-xs flex items-center justify-center">
                          {rev.buyerId?.name?.charAt(0).toUpperCase() || 'B'}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-bold text-slate-900">
                              {rev.buyerId?.name || 'Verified Buyer'}
                            </p>
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-bold text-emerald-700">
                              <ShieldCheck className="w-3 h-3" />
                              Verified Visitor
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500">
                            Toured on {rev.visitId?.visitDate || 'Completed'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-4 h-4 ${
                              s <= rev.rating ? 'text-amber-500 fill-amber-400' : 'text-slate-300'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    <p className="text-sm text-slate-700 leading-relaxed">{rev.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right 5 Columns: Sticky Price + Seller + Tabbed Visit / Inquiry Card */}
        <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-5">
          {/* Price Summary & Seller Card */}
          <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm space-y-5">
            <div className="flex items-baseline justify-between gap-2 pb-4 border-b border-slate-100">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Asking Price
                </p>
                <p className="font-heading text-3xl font-extrabold text-[#1E1B4B] mt-0.5">
                  {formatPrice(property.price, property.listingType)}
                </p>
              </div>
              <span className="px-3 py-1 rounded-xl bg-indigo-50 text-indigo-700 text-xs font-bold">
                For {property.listingType}
              </span>
            </div>

            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-3">
                {property.assignedAgentId
                  ? 'Assigned Representative Details'
                  : 'Property Owner / Seller Details'}
              </p>

              {(() => {
                const repCompany =
                  contactPerson?.companyName ||
                  property.agencyId?.companyName ||
                  property.sellerId?.companyName;
                const repRole = property.assignedAgentId
                  ? 'Sub-Agent'
                  : getPropertySellerLabel(property);
                const repAgencyCode =
                  contactPerson?.agencyCode ||
                  property.agencyId?.agencyCode ||
                  property.sellerId?.agencyCode;
                const isChannelPartnerRep =
                  contactPerson?.role === 'Channel Partner' ||
                  property.sellerType === 'Channel Partner';
                const repPartnerCode =
                  contactPerson?.partnerCode || property.sellerId?.partnerCode;
                const repLocation = [contactPerson?.address, contactPerson?.city]
                  .filter(Boolean)
                  .join(', ');
                const websiteHref = contactPerson?.website
                  ? /^https?:\/\//i.test(contactPerson.website)
                    ? contactPerson.website
                    : `https://${contactPerson.website}`
                  : '';

                return (
                  <>
                    <div className="flex items-start gap-3.5">
                      {contactPerson?.profilePicture ? (
                        <img
                          src={optimizeImageUrl(contactPerson.profilePicture, 400)}
                          alt={contactPerson.name}
                          className="w-14 h-14 rounded-2xl object-cover border border-indigo-200 shadow-sm shrink-0 bg-white"
                        />
                      ) : (
                        <div className="w-14 h-14 rounded-2xl bg-[#1E1B4B] text-white font-extrabold text-lg flex items-center justify-center shadow-sm shrink-0">
                          {contactPerson?.name?.charAt(0).toUpperCase()}
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <p className="text-base font-bold text-slate-900 break-words">
                          {contactPerson?.name}
                        </p>
                        {contactPerson?.designation && (
                          <p className="text-xs font-semibold text-slate-600 break-words">
                            {contactPerson.designation}
                          </p>
                        )}
                        {repCompany && (
                          <p className="text-xs font-semibold text-indigo-600 flex items-center gap-1 mt-0.5 break-words">
                            <Building2 className="w-3.5 h-3.5 shrink-0" />
                            <span>{repCompany}</span>
                          </p>
                        )}

                        <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                          {isChannelPartnerRep ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[10px] font-bold border bg-amber-50 text-amber-800 border-amber-200">
                              <ShieldCheck className="w-3 h-3 text-amber-600" />
                              Authorized Channel Partner
                            </span>
                          ) : (
                            <span
                              className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold border ${getRoleBadgeClass(
                                repRole
                              )}`}
                            >
                              {repRole}
                            </span>
                          )}
                          {repPartnerCode && (
                            <span className="inline-block px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-[10px] font-mono font-bold text-amber-800">
                              Partner Code: {repPartnerCode}
                            </span>
                          )}
                          {repAgencyCode && (
                            <span className="inline-block px-2 py-0.5 rounded bg-indigo-50 border border-indigo-200 text-[10px] font-mono font-bold text-indigo-700">
                              Code: {repAgencyCode}
                            </span>
                          )}
                          {contactPerson?.agentId && (
                            <span className="inline-block px-2 py-0.5 rounded bg-violet-50 border border-violet-200 text-[10px] font-mono font-bold text-violet-700">
                              ID: {contactPerson.agentId}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 pt-3.5 border-t border-slate-100 space-y-2 text-xs font-medium text-slate-600">
                      {contactPerson?.phone && (
                        <p className="flex items-center gap-2">
                          <Phone className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span className="text-slate-800 font-semibold">{contactPerson.phone}</span>
                        </p>
                      )}
                      {contactPerson?.email && (
                        <p className="flex items-center gap-2 min-w-0">
                          <Mail className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                          <span className="truncate">{contactPerson.email}</span>
                        </p>
                      )}
                      {repLocation && (
                        <p className="flex items-start gap-2">
                          <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                          <span>{repLocation}</span>
                        </p>
                      )}
                      {Number(contactPerson?.experienceYears) > 0 && (
                        <p className="flex items-center gap-2">
                          <Briefcase className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                          <span>
                            {contactPerson.experienceYears}+ Years of Real Estate Experience
                          </span>
                        </p>
                      )}
                      {contactPerson?.reraNumber && (
                        <p className="flex items-center gap-2">
                          <Award className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                          <span className="font-mono text-[11px] font-semibold text-slate-800">
                            RERA ID: {contactPerson.reraNumber}
                          </span>
                        </p>
                      )}
                      {contactPerson?.languages?.length > 0 && (
                        <p className="flex items-start gap-2">
                          <Languages className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span>Speaks: {contactPerson.languages.join(', ')}</span>
                        </p>
                      )}
                      {websiteHref && (
                        <p className="flex items-center gap-2 min-w-0">
                          <Globe className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                          <a
                            href={websiteHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-indigo-600 hover:underline truncate font-semibold"
                          >
                            {contactPerson.website}
                          </a>
                        </p>
                      )}
                      {property.assignedAgentId && (
                        <p className="flex items-center gap-2 text-indigo-700 font-semibold pt-1">
                          <UserCheck className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            Managed under {property.agencyId?.companyName || property.sellerId?.name}
                          </span>
                        </p>
                      )}
                    </div>

                    {contactPerson?.bio && (
                      <div className="mt-3.5 p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                          About {contactPerson.name}
                        </p>
                        <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">
                          {contactPerson.bio}
                        </p>
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
          </div>

          {/* Channel Partner Share Link CTA (shown when a Channel Partner views an approved Builder property) */}
          {user?.role === 'Channel Partner' &&
            user?.partnerCode &&
            property.approvalStatus === 'Approved' &&
            (property.sellerType === 'Builder' || property.sellerId?.role === 'Builder') && (
              <div className="bg-gradient-to-br from-amber-50 to-indigo-50/70 rounded-3xl border border-amber-200 p-5 shadow-sm space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-extrabold text-amber-900">
                  <Share2 className="w-4 h-4 text-amber-600" />
                  Co-Sell &amp; Capture Partner Leads
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Share this Builder project with buyers using your official referral code{' '}
                  <strong className="font-mono text-[#1E1B4B]">{user.partnerCode}</strong>.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const shareUrl = `${window.location.origin}/property/${property._id}?partner=${user.partnerCode}`;
                    navigator.clipboard?.writeText(shareUrl);
                    toast.success(
                      'Partner referral link copied! Share with buyers to capture leads.'
                    );
                  }}
                  className="w-full py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#1E1B4B] font-extrabold text-xs shadow-sm flex items-center justify-center gap-2 transition-colors"
                >
                  <Share2 className="w-4 h-4" />
                  Share via My Partner Link ({user.partnerCode})
                </button>
              </div>
            )}

          {/* Referral Attribution Banner (shown when buyer opens via ?partner=CP-PV-XXXX) */}
          {!isOwnProperty && referralPartnerCode && (
            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex items-center gap-2.5 shadow-sm">
              <ShieldCheck className="w-5 h-5 text-amber-600 shrink-0" />
              <p className="text-xs font-semibold text-amber-950">
                Referred via Authorized Channel Partner{' '}
                <span className="font-mono font-extrabold text-[#1E1B4B]">
                  ({referralPartnerCode})
                </span>
              </p>
            </div>
          )}

          {/* Tabbed Action Card */}
          {isOwnProperty ? (
            <div className="bg-indigo-50/70 rounded-3xl border border-indigo-200/80 p-6 text-center space-y-3">
              <h3 className="font-heading text-base font-bold text-[#1E1B4B]">
                This is Your Listed Property
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Check incoming user enquiries and reply directly from your Dashboard Enquiries tab.
              </p>
              <Link
                to="/dashboard?tab=enquiries"
                className="inline-flex items-center justify-center w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-colors"
              >
                Open Enquiries in Dashboard
              </Link>
            </div>
          ) : user ? (
            <div className="space-y-4">
              <div className="bg-white rounded-3xl border border-slate-200/80 shadow-lg overflow-hidden">
                {user.role === 'Buyer' ? (
                  <div className="grid grid-cols-2 border-b border-slate-200 bg-slate-50/70 p-1.5 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setActionTab('visit')}
                      className={`py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                        actionTab === 'visit'
                          ? 'bg-white text-[#1E1B4B] shadow-sm border border-slate-200/80'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      <Calendar className="w-4 h-4 text-emerald-600" />
                      Schedule Site Visit
                    </button>
                    <button
                      type="button"
                      onClick={() => setActionTab('inquiry')}
                      className={`py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                        actionTab === 'inquiry'
                          ? 'bg-white text-[#1E1B4B] shadow-sm border border-slate-200/80'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      <MessageSquare className="w-4 h-4 text-indigo-600" />
                      Send Enquiry
                    </button>
                  </div>
                ) : (
                  <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/70 flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-indigo-600" />
                    <span className="text-xs font-bold text-[#1E1B4B]">
                      Send Property Enquiry to Owner
                    </span>
                  </div>
                )}

                <div className="p-6">
                  {user.role === 'Buyer' && actionTab === 'visit' ? (
                  activeVisit ? (
                    <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-amber-900">
                          Active Visit Scheduled
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${getStatusBadgeClass(
                            activeVisit.status
                          )}`}
                        >
                          {activeVisit.status}
                        </span>
                      </div>
                      <p className="text-xs font-bold text-slate-900">
                        {activeVisit.visitDate} • {activeVisit.timeSlot}
                      </p>
                      <p className="text-xs text-amber-800">
                        You already have an active visit for this property. You can book another
                        slot once this visit is <strong>Completed</strong> or{' '}
                        <strong>Cancelled</strong>.
                      </p>
                      <Link
                        to="/dashboard?tab=visits"
                        className="inline-flex items-center justify-center w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition-colors"
                      >
                        Manage Visit in Dashboard
                      </Link>
                    </div>
                  ) : (
                    <form onSubmit={handleScheduleVisit} className="space-y-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                          Preferred Date
                        </label>
                        <input
                          type="date"
                          min={todayStr}
                          required
                          value={visitForm.visitDate}
                          onChange={(e) =>
                            setVisitForm({ ...visitForm, visitDate: e.target.value })
                          }
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-sm font-medium focus:outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-2">
                          Select Time Slot
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {VISIT_TIME_SLOTS.map((slot) => {
                            const isFull = bookedSlots.includes(slot);
                            const selected = !isFull && visitForm.timeSlot === slot;
                            return (
                              <button
                                key={slot}
                                type="button"
                                disabled={isFull}
                                onClick={() => {
                                  if (!isFull) setVisitForm({ ...visitForm, timeSlot: slot });
                                }}
                                className={`px-3 py-2 rounded-xl border text-[11px] font-semibold flex items-center justify-between gap-1.5 transition-all ${
                                  isFull
                                    ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                                    : selected
                                      ? 'bg-[#1E1B4B] text-white border-[#1E1B4B] shadow-sm'
                                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-indigo-300'
                                }`}
                              >
                                <span className="flex items-center gap-1.5 min-w-0">
                                  <Clock className="w-3.5 h-3.5 shrink-0" />
                                  <span className="truncate">{slot}</span>
                                </span>
                                {isFull && (
                                  <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 text-[10px] font-bold uppercase shrink-0">
                                    Full
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                        {VISIT_TIME_SLOTS.every((s) => bookedSlots.includes(s)) && (
                          <p className="mt-2 text-[11px] font-semibold text-rose-600">
                            All time slots on this date are full. Please select another date.
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                          Notes (Optional)
                        </label>
                        <input
                          type="text"
                          value={visitForm.buyerNotes}
                          onChange={(e) =>
                            setVisitForm({ ...visitForm, buyerNotes: e.target.value })
                          }
                          placeholder="e.g., Family tour, parking needed"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-sm focus:outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={
                          submittingVisit ||
                          !visitForm.timeSlot ||
                          bookedSlots.includes(visitForm.timeSlot)
                        }
                        className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm disabled:opacity-60 disabled:cursor-not-allowed transition-all"
                      >
                        <Calendar className="w-4 h-4" />
                        {submittingVisit ? 'Requesting Slot...' : 'Request Site Visit'}
                      </button>
                    </form>
                  )
                ) : (
                  <form onSubmit={handleSendInquiry} className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Your Budget (₹)
                      </label>
                      <input
                        type="number"
                        min="1"
                        required
                        value={inquiry.budget}
                        onChange={(e) => setInquiry({ ...inquiry, budget: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-sm font-medium focus:outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Inquiry Message
                      </label>
                      <textarea
                        rows="3"
                        required
                        value={inquiry.message}
                        onChange={(e) => setInquiry({ ...inquiry, message: e.target.value })}
                        placeholder="Ask about availability, floor plan, or pricing..."
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-sm focus:outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={submittingLead}
                      className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm disabled:opacity-60 transition-all"
                    >
                      <Send className="w-4 h-4" />
                      {submittingLead ? 'Sending Enquiry...' : 'Send Enquiry'}
                    </button>
                  </form>
                )}
              </div>
            </div>

              {/* User's Sent Enquiries & Owner Replies right on Property Page */}
              {myInquiries.length > 0 && (
                <div className="bg-white rounded-3xl border border-indigo-200/80 shadow-sm p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-heading text-sm font-extrabold text-[#1E1B4B] flex items-center gap-2">
                      <MessageSquare className="w-4 h-4 text-indigo-600" />
                      Your Enquiries &amp; Owner Replies
                    </h3>
                    <Link
                      to="/dashboard?tab=enquiries"
                      className="text-[11px] font-bold text-indigo-600 hover:underline"
                    >
                      Open Inbox →
                    </Link>
                  </div>

                  <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                    {myInquiries.map((inq) => (
                      <div
                        key={inq._id}
                        className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getStatusBadgeClass(
                              inq.status
                            )}`}
                          >
                            {inq.status}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {inq.createdAt ? new Date(inq.createdAt).toLocaleDateString() : ''}
                          </span>
                        </div>
                        <p className="text-xs text-slate-800 bg-white px-3 py-2 rounded-xl border border-slate-200">
                          &ldquo;{inq.message}&rdquo;
                        </p>

                        {inq.replies && inq.replies.length > 0 ? (
                          <div className="space-y-2 pl-2 border-l-2 border-emerald-300">
                            {inq.replies.map((rep, idx) => {
                              const isSelf = rep.senderId === user._id || rep.senderRole === 'Buyer';
                              return (
                                <div
                                  key={rep._id || idx}
                                  className={`p-2.5 rounded-xl border text-xs ${
                                    isSelf
                                      ? 'bg-indigo-50/70 border-indigo-200/80'
                                      : 'bg-emerald-50 border-emerald-200'
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-1 mb-0.5">
                                    <span className="font-bold text-slate-900">
                                      {rep.senderName}{' '}
                                      <span className="text-[10px] font-semibold text-emerald-700">
                                        ({isSelf ? 'You' : rep.senderRole})
                                      </span>
                                    </span>
                                    <span className="text-[10px] text-slate-400">
                                      {rep.createdAt
                                        ? new Date(rep.createdAt).toLocaleTimeString([], {
                                            hour: '2-digit',
                                            minute: '2-digit',
                                          })
                                        : ''}
                                    </span>
                                  </div>
                                  <p className="text-slate-700">{rep.text}</p>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <p className="text-[11px] text-amber-700 bg-amber-50 px-2.5 py-1.5 rounded-lg border border-amber-200/80">
                            Awaiting owner reply...
                          </p>
                        )}

                        <form
                          onSubmit={(e) => handleReplyOnProperty(e, inq._id)}
                          className="flex gap-1.5 pt-1"
                        >
                          <input
                            type="text"
                            value={replyTexts[inq._id] || ''}
                            onChange={(e) =>
                              setReplyTexts((prev) => ({ ...prev, [inq._id]: e.target.value }))
                            }
                            placeholder="Write follow-up..."
                            className="flex-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:border-indigo-600"
                          />
                          <button
                            type="submit"
                            disabled={sendingReplyId === inq._id}
                            className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shrink-0 disabled:opacity-50"
                          >
                            {sendingReplyId === inq._id ? '...' : 'Send'}
                          </button>
                        </form>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-indigo-50/70 rounded-3xl border border-indigo-200/80 p-6 text-center space-y-3">
              <h3 className="font-heading text-base font-bold text-[#1E1B4B]">
                Interested in this property?
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Sign in or create an account to send enquiries, receive owner replies, and schedule site visits.
              </p>
              <div className="flex gap-2.5 pt-1">
                <Link
                  to={`/login?redirect=${encodeURIComponent(`${location.pathname}${location.search}`)}`}
                  state={{ from: `${location.pathname}${location.search}` }}
                  className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to={`/register?redirect=${encodeURIComponent(`${location.pathname}${location.search}`)}`}
                  state={{ from: `${location.pathname}${location.search}` }}
                  className="flex-1 py-2.5 rounded-xl bg-white text-indigo-700 border border-indigo-200 hover:bg-indigo-50 text-xs font-semibold transition-colors"
                >
                  Register
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Related & Recommended Properties */}
      {relatedProperties.length > 0 && (
        <section className="pt-8 border-t border-slate-200 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-[11px] font-bold uppercase tracking-wider text-indigo-700 mb-2">
                Curated Suggestions
              </span>
              <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-[#1E1B4B]">
                Similar &amp; Recommended Properties
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Verified listings matching your preferences or trending across PropVista.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {relatedProperties.map((item) => (
              <PropertyCard key={item._id} property={item} />
            ))}
          </div>
        </section>
      )}

      {/* Full-Screen Lightbox Gallery Modal (!mt-0 avoids space-y-8 top gap) */}
      {modalImageIdx !== null && (
        <div className="fixed inset-0 !mt-0 z-[60] bg-slate-950/95 backdrop-blur-sm flex items-center justify-center p-2 sm:p-6">
          <button
            type="button"
            onClick={() => setModalImageIdx(null)}
            className="absolute top-4 right-4 z-10 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center"
            aria-label="Close Gallery"
          >
            <X className="w-5 h-5" />
          </button>

          {images.length > 1 && (
            <button
              type="button"
              onClick={() => setModalImageIdx((modalImageIdx - 1 + images.length) % images.length)}
              className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center mr-2 sm:mr-4 shrink-0"
              aria-label="Previous Image"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
          )}

          <div className="max-w-5xl w-full flex flex-col items-center justify-center gap-3">
            <img
              src={optimizeImageUrl(images[modalImageIdx], 800)}
              alt={`${property.title} preview`}
              className="max-w-full max-h-[85vh] object-contain rounded-xl mx-auto"
            />
            <p className="text-xs font-semibold text-slate-300">
              Photo {modalImageIdx + 1} of {images.length}
            </p>
          </div>

          {images.length > 1 && (
            <button
              type="button"
              onClick={() => setModalImageIdx((modalImageIdx + 1) % images.length)}
              className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center ml-2 sm:ml-4 shrink-0"
              aria-label="Next Image"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
