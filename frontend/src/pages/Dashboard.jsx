import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Ban,
  Building2,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Columns3,
  Compass,
  Copy,
  ExternalLink,
  ImagePlus,
  KeyRound,
  LayoutDashboard,
  Mail,
  MessageSquare,
  MoreVertical,
  Phone,
  Plus,
  Search,
  Send,
  Share2,
  ShieldCheck,
  Star,
  Table2,
  Trash2,
  TrendingUp,
  Unlock,
  UserCircle,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import {
  LEAD_STAGES,
  SELLER_ROLES,
  formatPrice,
  getRoleBadgeClass,
  getStatusBadgeClass,
  optimizeImageUrl,
} from '../utils/formatters';
import {
  fetchDashboardBundle,
  getCached,
  getDashboardCacheKey,
  invalidateCachePrefix,
  setCached,
} from '../utils/dataCache';
import { useRealtimeEvent } from '../context/RealtimeContext';

export default function Dashboard() {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const isSeller = user && SELLER_ROLES.includes(user.role);
  const isAgency = user?.role === 'Agency';
  const isChannelPartner = user?.role === 'Channel Partner';
  const isAdmin = user && ['Admin', 'Super Admin'].includes(user.role);
  const isBuyer = user?.role === 'Buyer';
  const isSubAgent = user?.role === 'Individual Agent' && Boolean(user?.agencyId);

  const rawTab = searchParams.get('tab') || 'overview';
  const initialTab = rawTab === 'leads' && isBuyer ? 'enquiries' : rawTab;
  const [activeTab, setActiveTab] = useState(initialTab);
  const [visitFilter, setVisitFilter] = useState('All');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [leadViewMode, setLeadViewMode] = useState('kanban'); // 'kanban' | 'table'
  const [enquiryScope, setEnquiryScope] = useState('received'); // 'received' | 'sent'

  const dashboardCacheKey = getDashboardCacheKey(user);
  const initialBundle = getCached(dashboardCacheKey);

  const [stats, setStats] = useState(() => initialBundle?.stats || {});
  const [properties, setProperties] = useState(() => initialBundle?.properties || []);
  const [leads, setLeads] = useState(() => initialBundle?.leads || []);
  const [visits, setVisits] = useState(() => initialBundle?.visits || []);
  const [myReviews, setMyReviews] = useState(() => initialBundle?.myReviews || []);
  const [subAgents, setSubAgents] = useState(() => initialBundle?.subAgents || []);
  const [builderProjects, setBuilderProjects] = useState(() => initialBundle?.builderProjects || []);
  const [projectSearch, setProjectSearch] = useState('');
  const [agencyCode, setAgencyCode] = useState(() => initialBundle?.agencyCode || '');
  const [agentSearch, setAgentSearch] = useState('');
  const [agentViewMode, setAgentViewMode] = useState('cards'); // 'cards' | 'table'
  const [loading, setLoading] = useState(() => !initialBundle);
  const [visitConflictAlert, setVisitConflictAlert] = useState('');
  const [enquiriesSeenAt, setEnquiriesSeenAt] = useState(0);

  // Reply input map keyed by leadId
  const [replyTexts, setReplyTexts] = useState({});
  const [sendingReplyId, setSendingReplyId] = useState(null);

  // Add Property Form state
  const [showAddProperty, setShowAddProperty] = useState(false);
  const [creatingProperty, setCreatingProperty] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [previewUrls, setPreviewUrls] = useState([]);
  const [propForm, setPropForm] = useState({
    title: '',
    description: '',
    price: '',
    listingType: 'Sale',
    category: 'Residential',
    propertyType: 'Flat',
    city: '',
    area: '',
    address: '',
    bedrooms: '2',
    bathrooms: '2',
    areaSqFt: '',
    amenities: '',
    assignedAgentId: '',
  });
  const [keyHighlights, setKeyHighlights] = useState(['', '']);

  // Add Sub-Agent state
  const [agentForm, setAgentForm] = useState({
    name: '',
    email: '',
    phone: '',
    agentId: '',
    password: '',
  });
  const [creatingAgent, setCreatingAgent] = useState(false);
  const [managingAgentId, setManagingAgentId] = useState(null);
  const tabContentRef = useRef(null);

  const switchTab = (tabId, nextVisitFilter = null) => {
    setActiveTab(tabId);
    setMobileNavOpen(false);
    if (nextVisitFilter) setVisitFilter(nextVisitFilter);
    else if (tabId === 'visits') setVisitFilter('All');
    setSearchParams(tabId === 'overview' ? {} : { tab: tabId });

    setTimeout(() => {
      tabContentRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  useEffect(() => {
    const paramTab = searchParams.get('tab');
    const resolvedTab = paramTab === 'leads' && isBuyer ? 'enquiries' : paramTab;
    if (resolvedTab && resolvedTab !== activeTab) {
      setActiveTab(resolvedTab);
    }
  }, [searchParams, isBuyer]);

  const syncDashboardCache = (patch) => {
    const cacheKey = getDashboardCacheKey(user);
    if (!cacheKey) return;
    const prev = getCached(cacheKey) || {
      stats,
      properties,
      leads,
      visits,
      myReviews,
      subAgents,
      agencyCode,
      builderProjects,
    };
    setCached(cacheKey, { ...prev, ...patch });
  };

  const applyBundleState = (bundle) => {
    if (!bundle) return;
    setStats(bundle.stats || {});
    setLeads(bundle.leads || []);
    setVisits(bundle.visits || []);
    if (isSeller) setProperties(bundle.properties || []);
    if (isBuyer) setMyReviews(bundle.myReviews || []);
    if (isAgency && user?.approvalStatus === 'Approved') {
      setAgencyCode(bundle.agencyCode || user?.agencyCode || '');
      setSubAgents(bundle.subAgents || []);
    }
    if (isChannelPartner) {
      setBuilderProjects(bundle.builderProjects || []);
    }
  };

  const loadDashboardData = async ({ silent = false } = {}) => {
    if (!user?._id) return;
    const cacheKey = getDashboardCacheKey(user);
    const cached = getCached(cacheKey);
    if (cached) {
      applyBundleState(cached);
      setLoading(false);
    } else if (!silent) {
      setLoading(true);
    }

    try {
      // Run user refresh and dashboard data fetch in parallel instead of sequentially
      const [, bundle] = await Promise.all([
        refreshUser().catch(() => null),
        fetchDashboardBundle(api, user),
      ]);
      applyBundleState(bundle);
    } catch (error) {
      if (!cached) {
        toast.error(error.response?.data?.message || 'Failed to load dashboard data');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?._id) {
      try {
        const stored = Number(
          localStorage.getItem(`propvista_enquiries_seen_${user._id}`) || 0
        );
        setEnquiriesSeenAt(Number.isFinite(stored) ? stored : 0);
      } catch {
        setEnquiriesSeenAt(0);
      }
      const cached = getCached(getDashboardCacheKey(user));
      loadDashboardData({ silent: Boolean(cached) });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?._id, user?.approvalStatus]);

  useRealtimeEvent(({ type }) => {
    if (!user?._id) return;
    if (
      [
        'property:created',
        'property:updated',
        'property:deleted',
        'property:approval_updated',
        'seller:approval_updated',
        'lead:updated',
        'visit:updated',
        'review:created',
        'agency:updated',
        'profile:updated',
        'user:registered',
      ].includes(type)
    ) {
      loadDashboardData({ silent: true });
    }
  });

  const handleFileChange = (e) => {
    const incoming = Array.from(e.target.files || []);
    e.target.value = '';
    if (incoming.length === 0) return;

    const existingKeys = new Set(
      selectedFiles.map((f) => `${f.name}_${f.size}_${f.lastModified}`)
    );
    const uniqueNew = incoming.filter(
      (f) => !existingKeys.has(`${f.name}_${f.size}_${f.lastModified}`)
    );
    const combined = [...selectedFiles, ...uniqueNew];

    if (combined.length > 6) {
      toast.error('Maximum 6 images allowed per property; extra files were skipped.');
    }

    const capped = combined.slice(0, 6);
    setSelectedFiles(capped);
    setPreviewUrls(capped.map((f) => URL.createObjectURL(f)));
  };

  const handleRemoveSelectedFile = (removeIdx) => {
    const nextFiles = selectedFiles.filter((_, idx) => idx !== removeIdx);
    setSelectedFiles(nextFiles);
    setPreviewUrls(nextFiles.map((f) => URL.createObjectURL(f)));
  };

  const handleHighlightChange = (idx, value) => {
    setKeyHighlights((prev) => prev.map((item, i) => (i === idx ? value : item)));
  };

  const handleAddHighlightPoint = () => {
    if (keyHighlights.length >= 10) {
      toast.error('Maximum 10 key highlight points allowed');
      return;
    }
    setKeyHighlights((prev) => [...prev, '']);
  };

  const handleRemoveHighlightPoint = (idx) => {
    if (keyHighlights.length <= 1) {
      setKeyHighlights(['']);
      return;
    }
    setKeyHighlights((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleCreateProperty = async (e) => {
    e.preventDefault();
    if (selectedFiles.length === 0) {
      toast.error('Please upload at least one property photo');
      return;
    }

    setCreatingProperty(true);
    try {
      const formData = new FormData();
      Object.entries(propForm).forEach(([k, v]) => {
        if (v !== '') formData.append(k, v);
      });
      const cleanHighlights = keyHighlights.map((h) => h.trim()).filter(Boolean);
      if (cleanHighlights.length > 0) {
        formData.append('keyHighlights', JSON.stringify(cleanHighlights));
      }
      selectedFiles.forEach((file) => {
        formData.append('images', file);
      });

      const { data } = await api.post('/properties', formData);

      toast.success(data.message);
      if (data.property) {
        setProperties((curr) => [data.property, ...curr]);
      }
      setShowAddProperty(false);
      setSelectedFiles([]);
      setPreviewUrls([]);
      setKeyHighlights(['', '']);
      setPropForm({
        title: '',
        description: '',
        price: '',
        listingType: 'Sale',
        category: 'Residential',
        propertyType: 'Flat',
        city: '',
        area: '',
        address: '',
        bedrooms: '2',
        bathrooms: '2',
        areaSqFt: '',
        amenities: '',
        assignedAgentId: '',
      });
      invalidateCachePrefix('properties:list:');
      loadDashboardData({ silent: true });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to publish property');
    } finally {
      setCreatingProperty(false);
    }
  };

  const handleDeleteProperty = async (propertyId) => {
    if (!window.confirm('Delete this property listing?')) return;
    const prevProps = properties;
    const nextProps = properties.filter((p) => p._id !== propertyId);
    setProperties(nextProps);
    syncDashboardCache({ properties: nextProps });
    try {
      const { data } = await api.delete(`/properties/${propertyId}`);
      toast.success(data.message);
      invalidateCachePrefix('properties:list:');
      loadDashboardData({ silent: true });
    } catch (error) {
      setProperties(prevProps);
      syncDashboardCache({ properties: prevProps });
      toast.error(error.response?.data?.message || 'Failed to delete property');
    }
  };

  const handleLeadStageChange = async (leadId, status) => {
    const prevLeads = leads;
    const optimisticLeads = leads.map((l) => (l._id === leadId ? { ...l, status } : l));
    setLeads(optimisticLeads);
    try {
      const { data } = await api.patch(`/leads/${leadId}/status`, { status });
      toast.success(data.message);
      const nextLeads = optimisticLeads.map((l) => (l._id === leadId ? data.lead : l));
      setLeads(nextLeads);
      const statsRes = await api.get('/dashboard/stats');
      const nextStats = statsRes.data.stats || {};
      setStats(nextStats);
      syncDashboardCache({ leads: nextLeads, stats: nextStats });
    } catch (error) {
      setLeads(prevLeads);
      toast.error(error.response?.data?.message || 'Failed to update lead stage');
    }
  };

  const handleSendLeadReply = async (e, leadId) => {
    e.preventDefault();
    const text = (replyTexts[leadId] || '').trim();
    if (!text) {
      toast.error('Please enter a reply message');
      return;
    }
    setSendingReplyId(leadId);
    try {
      const { data } = await api.post(`/leads/${leadId}/reply`, { text });
      toast.success(data.message);
      const nextLeads = leads.map((l) => (l._id === leadId ? data.lead : l));
      setLeads(nextLeads);
      syncDashboardCache({ leads: nextLeads });
      setReplyTexts((prev) => ({ ...prev, [leadId]: '' }));
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to send reply');
    } finally {
      setSendingReplyId(null);
    }
  };

  const handleVisitStatusChange = async (visitId, status) => {
    setVisitConflictAlert('');
    const prevVisits = visits;
    const optimisticVisits = visits.map((v) => (v._id === visitId ? { ...v, status } : v));
    setVisits(optimisticVisits);
    try {
      const { data } = await api.patch(`/visits/${visitId}/status`, { status });
      toast.success(data.message);
      const nextVisits = optimisticVisits.map((v) => (v._id === visitId ? data.visit : v));
      setVisits(nextVisits);
      const statsRes = await api.get('/dashboard/stats');
      const nextStats = statsRes.data.stats || {};
      setStats(nextStats);
      syncDashboardCache({ visits: nextVisits, stats: nextStats });
    } catch (error) {
      setVisits(prevVisits);
      const msg = error.response?.data?.message || 'Failed to update visit status';
      if (error.response?.status === 409) {
        setVisitConflictAlert(msg);
      }
      toast.error(msg, { duration: 5000 });
    }
  };

  const handleCreateSubAgent = async (e) => {
    e.preventDefault();
    setCreatingAgent(true);
    try {
      const { data } = await api.post('/agency/agents', agentForm);
      toast.success(data.message);
      if (data.agent) {
        const nextAgents = [data.agent, ...subAgents];
        setSubAgents(nextAgents);
        syncDashboardCache({ subAgents: nextAgents });
      }
      setAgentForm({
        name: '',
        email: '',
        phone: '',
        agentId: '',
        password: '',
      });
      invalidateCachePrefix('properties:list:');
      loadDashboardData({ silent: true });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to add sub-agent');
    } finally {
      setCreatingAgent(false);
    }
  };

  const handleCopyCode = (code, label = 'Agency Code') => {
    if (!code) return;
    navigator.clipboard?.writeText(code);
    toast.success(`Copied ${label}: ${code}`);
  };

  const handleCopyPartnerLink = (propertyId) => {
    if (!user?.partnerCode) {
      toast.error('Partner Code will be available once your account is approved.');
      return;
    }
    const shareUrl = `${window.location.origin}/property/${propertyId}?partner=${user.partnerCode}`;
    navigator.clipboard?.writeText(shareUrl);
    toast.success('Partner referral link copied! Share with buyers to capture leads.');
  };

  const handleToggleBlockSubAgent = async (agent) => {
    const nextBlocked = !agent.isBlocked;
    const prevAgents = subAgents;
    const optimisticAgents = subAgents.map((a) =>
      a._id === agent._id ? { ...a, isBlocked: nextBlocked } : a
    );
    setSubAgents(optimisticAgents);
    setManagingAgentId(agent._id);
    try {
      const { data } = await api.patch(`/agency/agents/${agent._id}/block`, {
        isBlocked: nextBlocked,
      });
      toast.success(data.message);
      syncDashboardCache({ subAgents: optimisticAgents });
    } catch (error) {
      setSubAgents(prevAgents);
      toast.error(error.response?.data?.message || 'Failed to update sub-agent access');
    } finally {
      setManagingAgentId(null);
    }
  };

  const handleRemoveSubAgent = async (agent) => {
    const ok = window.confirm(
      `Remove sub-agent "${agent.name}" (${agent.agentId || agent.email})? They will no longer be able to log in and their assigned listings will be unassigned.`
    );
    if (!ok) return;

    const prevAgents = subAgents;
    const nextAgents = subAgents.filter((a) => a._id !== agent._id);
    setSubAgents(nextAgents);
    setManagingAgentId(agent._id);
    try {
      const { data } = await api.delete(`/agency/agents/${agent._id}`);
      toast.success(data.message);
      syncDashboardCache({ subAgents: nextAgents });
      invalidateCachePrefix('properties:list:');
      loadDashboardData({ silent: true });
    } catch (error) {
      setSubAgents(prevAgents);
      toast.error(error.response?.data?.message || 'Failed to remove sub-agent');
    } finally {
      setManagingAgentId(null);
    }
  };

  const handleAssignProperty = async (propertyId, agentId) => {
    try {
      const { data } = await api.patch('/agency/assign-property', { propertyId, agentId });
      toast.success(data.message);
      invalidateCachePrefix('properties:list:');
      loadDashboardData({ silent: true });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to assign property');
    }
  };

  const handleAssignLead = async (leadId, agentId) => {
    try {
      const { data } = await api.patch('/agency/assign-lead', { leadId, agentId });
      toast.success(data.message);
      invalidateCachePrefix('properties:list:');
      loadDashboardData({ silent: true });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to assign lead');
    }
  };

  const userIdStr = user?._id?.toString();
  const receivedEnquiries = leads.filter(
    (l) => (l.buyerId?._id || l.buyerId)?.toString() !== userIdStr
  );
  const sentEnquiries = leads.filter(
    (l) => (l.buyerId?._id || l.buyerId)?.toString() === userIdStr
  );
  const displayEnquiries = isBuyer
    ? sentEnquiries
    : enquiryScope === 'sent'
      ? sentEnquiries
      : receivedEnquiries;

  // Check whether a lead has an unseen incoming enquiry or an unseen reply from the other party
  const isLeadUnread = (lead) => {
    if (!userIdStr) return false;
    const isSelfBuyer = (lead.buyerId?._id || lead.buyerId)?.toString() === userIdStr;
    const replies = lead.replies || [];

    if (enquiriesSeenAt === 0) {
      const hasIncomingReply = replies.some(
        (rep) => (rep.senderId?._id || rep.senderId)?.toString() !== userIdStr
      );
      if (isSelfBuyer) return hasIncomingReply;
      return lead.status === 'New' || hasIncomingReply;
    }

    const createdMs = lead.createdAt ? new Date(lead.createdAt).getTime() : 0;
    const isNewIncomingEnquiry = !isSelfBuyer && createdMs > enquiriesSeenAt;
    const hasNewReplyFromOther = replies.some((rep) => {
      const senderStr = (rep.senderId?._id || rep.senderId)?.toString();
      const repMs = rep.createdAt ? new Date(rep.createdAt).getTime() : 0;
      return senderStr !== userIdStr && repMs > enquiriesSeenAt;
    });

    return isNewIncomingEnquiry || hasNewReplyFromOther;
  };

  const unreadEnquiryCount = leads.filter(isLeadUnread).length;
  const enquiryBadgeCount = unreadEnquiryCount;

  // Clear Enquiries notification badge automatically once the user views the Enquiries tab
  useEffect(() => {
    if (!loading && activeTab === 'enquiries' && userIdStr) {
      let maxTs = Date.now();
      leads.forEach((lead) => {
        const cTs = lead.createdAt ? new Date(lead.createdAt).getTime() : 0;
        if (cTs > maxTs) maxTs = cTs;
        (lead.replies || []).forEach((rep) => {
          const rTs = rep.createdAt ? new Date(rep.createdAt).getTime() : 0;
          if (rTs > maxTs) maxTs = rTs;
        });
      });
      if (maxTs > enquiriesSeenAt) {
        setEnquiriesSeenAt(maxTs);
        try {
          localStorage.setItem(`propvista_enquiries_seen_${userIdStr}`, String(maxTs));
        } catch {
          // Ignore storage errors
        }
      }
    }
  }, [loading, activeTab, leads, userIdStr, enquiriesSeenAt]);

  const navItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    ...(isSeller ? [{ id: 'properties', label: 'My Properties', icon: Building2 }] : []),
    {
      id: 'enquiries',
      label: 'Enquiries',
      icon: MessageSquare,
      badge: enquiryBadgeCount,
    },
    ...(!isBuyer
      ? [{ id: 'leads', label: 'Lead Pipeline', icon: ClipboardList }]
      : []),
    { id: 'visits', label: 'Site Visits', icon: CalendarCheck },
    ...(isChannelPartner
      ? [{ id: 'promote', label: 'Builder Projects', icon: Share2 }]
      : []),
    ...(isBuyer ? [{ id: 'reviews', label: 'My Reviews', icon: Star }] : []),
    ...(isAgency ? [{ id: 'team', label: 'Sub-Agents', icon: Users }] : []),
  ];

  const kpiCards = () => {
    if (isAdmin) {
      return [
        {
          label: 'Pending Sellers',
          statusLabel: 'Awaiting review',
          value: stats.pendingSellers ?? 0,
          icon: Users,
          iconBg: 'bg-amber-50 text-amber-600',
          tabKey: 'admin-sellers',
          onClick: () => navigate('/admin?tab=sellers'),
        },
        {
          label: 'Pending Properties',
          statusLabel: 'Verification queue',
          value: stats.pendingProperties ?? 0,
          icon: Building2,
          iconBg: 'bg-rose-50 text-rose-600',
          tabKey: 'admin-properties',
          onClick: () => navigate('/admin?tab=properties'),
        },
        {
          label: 'Active Enquiries',
          statusLabel: 'Open inquiries',
          value: stats.activeLeads ?? 0,
          icon: MessageSquare,
          iconBg: 'bg-indigo-50 text-indigo-600',
          tabKey: 'enquiries',
          onClick: () => switchTab('enquiries'),
        },
        {
          label: 'Scheduled Visits',
          statusLabel: 'Upcoming tours',
          value: stats.scheduledVisits ?? 0,
          icon: CalendarCheck,
          iconBg: 'bg-emerald-50 text-emerald-600',
          tabKey: 'visits',
          onClick: () => switchTab('visits', 'Active'),
        },
      ];
    }
    if (isBuyer) {
      return [
        {
          label: 'Sent Enquiries',
          statusLabel: 'Track replies',
          value: stats.totalInquiries ?? 0,
          icon: MessageSquare,
          iconBg: 'bg-indigo-50 text-indigo-600',
          tabKey: 'enquiries',
          onClick: () => switchTab('enquiries'),
        },
        {
          label: 'Scheduled Visits',
          statusLabel: 'Requested & confirmed',
          value: stats.scheduledVisits ?? 0,
          icon: CalendarCheck,
          iconBg: 'bg-amber-50 text-amber-600',
          tabKey: 'visits-active',
          onClick: () => switchTab('visits', 'Active'),
        },
        {
          label: 'Completed Visits',
          statusLabel: 'Eligible for review',
          value: stats.completedVisits ?? 0,
          icon: CheckCircle2,
          iconBg: 'bg-emerald-50 text-emerald-600',
          tabKey: 'visits-completed',
          onClick: () => switchTab('visits', 'Completed'),
        },
        {
          label: 'Reviews Written',
          statusLabel: 'Verified feedback',
          value: stats.reviewsSubmitted ?? 0,
          icon: Star,
          iconBg: 'bg-purple-50 text-purple-600',
          tabKey: 'reviews',
          onClick: () => switchTab('reviews'),
        },
      ];
    }
    if (isChannelPartner) {
      return [
        {
          label: 'Total Listed Properties',
          statusLabel: `${stats.approvedProperties ?? 0} approved live`,
          value: stats.totalListings ?? 0,
          icon: Building2,
          iconBg: 'bg-indigo-50 text-indigo-600',
          tabKey: 'properties',
          onClick: () => switchTab('properties'),
        },
        {
          label: 'Pending Admin Approvals',
          statusLabel: 'Awaiting verification',
          value: stats.pendingProperties ?? 0,
          icon: CheckCircle2,
          iconBg: 'bg-amber-50 text-amber-600',
          tabKey: 'properties',
          onClick: () => switchTab('properties'),
        },
        {
          label: 'Active Buyer Leads',
          statusLabel: 'Enquiries & pipeline',
          value: stats.activeLeads ?? 0,
          icon: MessageSquare,
          iconBg: 'bg-emerald-50 text-emerald-600',
          tabKey: 'enquiries',
          onClick: () => switchTab('enquiries'),
        },
        {
          label: 'Scheduled Site Visits',
          statusLabel: 'Upcoming tours',
          value: stats.scheduledVisits ?? 0,
          icon: CalendarCheck,
          iconBg: 'bg-sky-50 text-sky-600',
          tabKey: 'visits',
          onClick: () => switchTab('visits', 'Active'),
        },
      ];
    }
    return [
      {
        label: isSubAgent ? 'Assigned Listings' : 'Total Listings',
        statusLabel: `${stats.pendingProperties ?? 0} pending`,
        value: (isSubAgent ? stats.assignedListings : stats.totalListings) ?? 0,
        icon: Building2,
        iconBg: 'bg-indigo-50 text-indigo-600',
        tabKey: 'properties',
        onClick: () => switchTab('properties'),
      },
      {
        label: isAgency ? 'Sub-Agents' : 'Approved Listings',
        statusLabel: isAgency ? 'Active team' : 'Live on marketplace',
        value: (isAgency ? stats.subAgentsCount : stats.approvedProperties) ?? 0,
        icon: isAgency ? Users : CheckCircle2,
        iconBg: 'bg-emerald-50 text-emerald-600',
        tabKey: isAgency ? 'team' : 'properties',
        onClick: () => switchTab(isAgency ? 'team' : 'properties'),
      },
      {
        label: 'Enquiries & Leads',
        statusLabel: 'Reply to buyers',
        value: stats.activeLeads ?? 0,
        icon: MessageSquare,
        iconBg: 'bg-amber-50 text-amber-600',
        tabKey: 'enquiries',
        onClick: () => switchTab('enquiries'),
      },
      {
        label: 'Scheduled Visits',
        statusLabel: 'Upcoming tours',
        value: stats.scheduledVisits ?? 0,
        icon: CalendarCheck,
        iconBg: 'bg-sky-50 text-sky-600',
        tabKey: 'visits',
        onClick: () => switchTab('visits', 'Active'),
      },
    ];
  };

  const filteredVisits = visits.filter((v) => {
    if (visitFilter === 'Active') return ['Requested', 'Confirmed'].includes(v.status);
    if (visitFilter === 'Completed') return v.status === 'Completed';
    if (visitFilter === 'Cancelled') return v.status === 'Cancelled';
    return true;
  });

  const reviewedPropertyIds = new Set(
    myReviews.map((r) => r.propertyId?._id?.toString() || r.propertyId?.toString())
  );
  const completedVisitsAwaitingReview = visits.filter(
    (v) =>
      v.status === 'Completed' &&
      !reviewedPropertyIds.has(v.propertyId?._id?.toString() || v.propertyId?.toString())
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Pending / Rejected Seller Alert Banner */}
      {isSeller && user.approvalStatus !== 'Approved' && (
        <div
          className={`mb-6 p-4 rounded-2xl border flex items-start gap-3 ${
            user.approvalStatus === 'Rejected'
              ? 'bg-rose-50 border-rose-200 text-rose-900'
              : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}
        >
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-extrabold">Account Status: {user.approvalStatus}</h3>
            <p className="text-xs mt-0.5">
              {user.approvalStatus === 'Rejected'
                ? `Your seller application was rejected${user.rejectionReason ? `: ${user.rejectionReason}` : '.'}`
                : 'Your seller account is awaiting Admin/Super Admin approval. Once approved, you can publish new properties and manage leads.'}
            </p>
          </div>
        </div>
      )}

      {/* Clean SaaS Top Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-900">
            Workspace Dashboard
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Signed in as <strong className="text-slate-700">{user?.name}</strong> •{' '}
            <span className="text-indigo-600 font-semibold">
              {isSubAgent ? 'Agency Sub-Agent' : user?.role}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {isSeller && user.approvalStatus === 'Approved' && !isSubAgent && (
            <button
              type="button"
              onClick={() => {
                switchTab('properties');
                setShowAddProperty(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm transition-colors"
            >
              <Plus className="w-4 h-4" />
              New Property
            </button>
          )}
          <Link
            to="/profile"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 hover:border-indigo-300 text-xs font-semibold text-slate-700 shadow-sm transition-colors"
          >
            <UserCircle className="w-4 h-4 text-indigo-600" />
            Profile
          </Link>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Fixed Left SaaS Sidebar Panel (3-Dot Menu Drawer on Mobile) */}
        <aside className="w-full lg:w-64 shrink-0 lg:sticky lg:top-24">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-3">
            {/* User Summary + Mobile 3-Dot Menu Toggle */}
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <Link
                to="/profile"
                className="flex items-center gap-2.5 min-w-0 group"
                title="View & Edit Profile"
              >
                {user?.profilePicture ? (
                  <img
                    src={optimizeImageUrl(user.profilePicture, 200)}
                    alt={user.name}
                    className="w-9 h-9 rounded-xl object-cover border border-indigo-200 shrink-0"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-xl bg-[#1E1B4B] text-white font-bold text-xs flex items-center justify-center shrink-0">
                    {user?.name?.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 break-words leading-snug group-hover:text-indigo-700">
                    {user?.name}
                  </p>
                  <span
                    className={`inline-block mt-0.5 px-1.5 py-0.2 rounded text-[10px] font-bold border ${getRoleBadgeClass(
                      isSubAgent ? 'Sub-Agent' : user?.role
                    )}`}
                  >
                    {isSubAgent ? 'Sub-Agent' : user?.role}
                  </span>
                  {isSubAgent && (user?.agentId || user?.agencyCode) && (
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-mono font-semibold text-indigo-600 mt-1">
                      {user?.agentId && <span>ID: {user.agentId}</span>}
                      {user?.agencyCode && <span>Code: {user.agencyCode}</span>}
                    </div>
                  )}
                  {isChannelPartner && user?.partnerCode && (
                    <span className="block text-[10px] font-mono font-bold text-amber-700 mt-1">
                      {user.partnerCode}
                    </span>
                  )}
                </div>
              </Link>

              {/* Mobile Current Tab Pill + 3-Dot Button */}
              <div className="flex lg:hidden items-center gap-2 shrink-0">
                <span className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-semibold">
                  {navItems.find((i) => i.id === activeTab)?.label || 'Menu'}
                </span>
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(!mobileNavOpen)}
                  className="relative p-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 transition-colors"
                  aria-label="Toggle dashboard menu"
                >
                  {mobileNavOpen ? (
                    <X className="w-4 h-4" />
                  ) : (
                    <MoreVertical className="w-4 h-4" />
                  )}
                  {!mobileNavOpen && unreadEnquiryCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-white" />
                  )}
                </button>
              </div>
            </div>

            {/* Navigation Options (Vertical Dropdown on Mobile 3-Dot, Always Open on Desktop) */}
            <nav
              className={`${
                mobileNavOpen ? 'flex' : 'hidden'
              } lg:flex flex-col gap-1.5`}
            >
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => switchTab(item.id)}
                    title={item.label}
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm w-full transition-all ${
                      active
                        ? 'bg-indigo-50 text-indigo-700 font-semibold ring-1 ring-indigo-200/80'
                        : 'text-slate-600 font-medium hover:bg-slate-100/80 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="flex-1 text-left">{item.label}</span>
                    {item.badge > 0 && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold leading-none ${
                          active
                            ? 'bg-indigo-600 text-white'
                            : 'bg-rose-500 text-white'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}

              {isAdmin && (
                <Link
                  to="/admin"
                  onClick={() => setMobileNavOpen(false)}
                  title="Open Admin Panel"
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold text-indigo-700 bg-indigo-50/60 hover:bg-indigo-100 transition-colors w-full"
                >
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>Admin Approvals</span>
                </Link>
              )}
            </nav>
          </div>
        </aside>

        {/* Main Content Area */}
        <section ref={tabContentRef} className="flex-1 min-w-0 w-full space-y-6 scroll-mt-24">
          {/* OVERVIEW TAB (Only shown when activeTab === 'overview') */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Top Partner Identity Banner for Channel Partners */}
              {isChannelPartner && (
                <div className="rounded-3xl bg-gradient-to-br from-[#1E1B4B] via-indigo-950 to-amber-950/90 text-white p-6 shadow-md border border-amber-400/30">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/40 text-[11px] font-bold uppercase tracking-wider text-amber-200">
                          <ShieldCheck className="w-3.5 h-3.5 text-amber-300" />
                          {user?.approvalStatus === 'Approved'
                            ? 'Verified Channel Partner'
                            : `Channel Partner (${user?.approvalStatus})`}
                        </span>
                        {user?.companyName && (
                          <span className="text-xs font-semibold text-indigo-200">
                            • {user.companyName}
                          </span>
                        )}
                      </div>

                      <h2 className="font-heading text-xl sm:text-2xl font-extrabold tracking-tight">
                        Welcome, {user?.name}
                      </h2>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <span className="text-xs text-indigo-200">Official Partner Code:</span>
                        {user?.partnerCode ? (
                          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-400/15 border border-amber-300/35">
                            <KeyRound className="w-3.5 h-3.5 text-amber-300" />
                            <span className="font-mono text-sm font-extrabold tracking-wider text-amber-200">
                              {user.partnerCode}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopyCode(user.partnerCode, 'Partner Code')}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white/15 hover:bg-white/25 text-[11px] font-bold text-white transition-colors"
                              title="Copy Partner Code"
                            >
                              <Copy className="w-3 h-3" />
                              Copy Code
                            </button>
                          </div>
                        ) : (
                          <span className="px-3 py-1 rounded-xl bg-white/10 border border-white/15 text-xs font-medium text-indigo-200">
                            Assigned automatically upon Admin approval
                          </span>
                        )}
                      </div>
                    </div>

                    {isChannelPartner && (
                      <button
                        type="button"
                        onClick={() => switchTab('promote')}
                        className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-white/15 hover:bg-white/25 text-white font-bold text-xs sm:text-sm border border-white/20 transition-all"
                      >
                        <Share2 className="w-4 h-4 text-amber-300" />
                        Builder Projects ({builderProjects.length})
                      </button>
                    )}

                    {user?.approvalStatus === 'Approved' && (
                      <button
                        type="button"
                        onClick={() => {
                          switchTab('properties');
                          setShowAddProperty(true);
                        }}
                        className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-[#1E1B4B] font-extrabold text-xs sm:text-sm shadow-lg transition-all self-start lg:self-auto shrink-0"
                      >
                        <Plus className="w-4 h-4" />
                        List Partner Property
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Single Row of Numbered Clickable Options */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {kpiCards().map((card) => {
                  const Icon = card.icon;
                  return (
                    <button
                      key={card.label}
                      type="button"
                      onClick={card.onClick}
                      className="group text-left bg-white rounded-2xl border border-slate-200/80 hover:border-indigo-400 p-5 shadow-sm hover:shadow-xl transition-all duration-300 cursor-pointer"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center ${card.iconBg}`}
                        >
                          <Icon className="w-5 h-5" />
                        </div>
                        <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-indigo-600 group-hover:translate-x-0.5 transition-all" />
                      </div>
                      <p className="font-heading text-3xl font-extrabold text-slate-900 mt-4">
                        {loading ? '—' : card.value}
                      </p>
                      <p className="text-xs font-bold text-slate-700 mt-1 group-hover:text-indigo-700 transition-colors">
                        {card.label}
                      </p>
                      <p className="text-[11px] font-medium text-slate-400 mt-0.5">
                        {card.statusLabel}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-heading text-lg font-extrabold text-slate-900 flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-indigo-600" />
                    Quick Workspace Actions
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    {isBuyer &&
                      'Click any card above to open and scroll directly to your inquiries, site visits, or verified reviews.'}
                    {isSeller &&
                      'Click any card above to manage listings, advance buyer leads, or confirm site tours.'}
                    {isAdmin &&
                      'Click any card above to review pending seller registrations, property approvals, or leads.'}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 shrink-0">
                  {isBuyer && (
                    <Link
                      to="/"
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm transition-colors"
                    >
                      <Compass className="w-4 h-4" />
                      Explore Properties
                    </Link>
                  )}
                  {isSeller && (
                    <button
                      type="button"
                      onClick={() => switchTab('enquiries')}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-semibold shadow-sm transition-colors"
                    >
                      <MessageSquare className="w-4 h-4" />
                      Enquiries
                      {unreadEnquiryCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-bold leading-none">
                          {unreadEnquiryCount}
                        </span>
                      )}
                    </button>
                  )}
                  {isAdmin && (
                    <Link
                      to="/admin"
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1E1B4B] hover:bg-indigo-900 text-white text-xs font-semibold shadow-sm transition-colors"
                    >
                      <ShieldCheck className="w-4 h-4 text-amber-400" />
                      Open Admin Approvals
                    </Link>
                  )}
                </div>
              </div>

              {isSeller && (
                <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-heading text-sm font-bold text-slate-900">
                      Lead Pipeline Breakdown
                    </h3>
                    <button
                      type="button"
                      onClick={() => switchTab('leads')}
                      className="text-xs font-semibold text-indigo-600 hover:underline inline-flex items-center gap-1"
                    >
                      Open Kanban Board <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                    {LEAD_STAGES.map((stage) => {
                      const count = receivedEnquiries.filter((l) => l.status === stage).length;
                      return (
                        <button
                          key={stage}
                          type="button"
                          onClick={() => switchTab('leads')}
                          className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/70 hover:border-indigo-300 hover:bg-indigo-50/40 text-left transition-colors"
                        >
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border ${getStatusBadgeClass(
                              stage
                            )}`}
                          >
                            {stage}
                          </span>
                          <p className="font-heading text-2xl font-extrabold text-slate-900 mt-2">
                            {count}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* PROPERTIES TAB (Sellers) */}
          {activeTab === 'properties' && isSeller && (
            <div className="space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-heading text-lg font-extrabold text-slate-900">
                    {isSubAgent ? 'Assigned Properties' : 'My Property Listings'}
                  </h2>
                  <p className="text-xs text-slate-500">
                    New property listings require Admin approval before going live.
                  </p>
                </div>

                {!isSubAgent && (
                  <button
                    type="button"
                    disabled={user.approvalStatus !== 'Approved'}
                    onClick={() => setShowAddProperty(!showAddProperty)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm disabled:opacity-50"
                  >
                    {showAddProperty ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                    {showAddProperty ? 'Close Form' : 'Add New Property'}
                  </button>
                )}
              </div>

              {showAddProperty && (
                <form
                  onSubmit={handleCreateProperty}
                  className="bg-white rounded-2xl border-2 border-indigo-200 p-6 shadow-md space-y-4"
                >
                  <h3 className="font-heading text-base font-extrabold text-slate-900">
                    Publish New Property Listing
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Property Title *
                      </label>
                      <input
                        type="text"
                        required
                        value={propForm.title}
                        onChange={(e) => setPropForm({ ...propForm, title: e.target.value })}
                        placeholder="e.g. Lakeview 3BHK Designer Flat"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-sm focus:outline-none focus:bg-white focus:border-indigo-600"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Price (₹) *
                      </label>
                      <input
                        type="number"
                        min="1"
                        required
                        value={propForm.price}
                        onChange={(e) => setPropForm({ ...propForm, price: e.target.value })}
                        placeholder="e.g. 9500000"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-sm focus:outline-none focus:bg-white focus:border-indigo-600"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Listing Type *
                      </label>
                      <select
                        value={propForm.listingType}
                        onChange={(e) => setPropForm({ ...propForm, listingType: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-sm focus:outline-none focus:border-indigo-600"
                      >
                        <option value="Sale">Sale</option>
                        <option value="Rent">Rent</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Category *
                      </label>
                      <select
                        value={propForm.category}
                        onChange={(e) => setPropForm({ ...propForm, category: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-sm focus:outline-none focus:border-indigo-600"
                      >
                        <option value="Residential">Residential</option>
                        <option value="Commercial">Commercial</option>
                        <option value="Plot">Plot</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Property Type *
                      </label>
                      <select
                        value={propForm.propertyType}
                        onChange={(e) => setPropForm({ ...propForm, propertyType: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-sm focus:outline-none focus:border-indigo-600"
                      >
                        <option value="Flat">Flat</option>
                        <option value="Villa">Villa</option>
                        <option value="Office">Office</option>
                        <option value="Shop">Shop</option>
                        <option value="Land">Land</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">City *</label>
                      <input
                        type="text"
                        required
                        value={propForm.city}
                        onChange={(e) => setPropForm({ ...propForm, city: e.target.value })}
                        placeholder="e.g. Kolkata"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-sm focus:outline-none focus:border-indigo-600"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Area / Locality *
                      </label>
                      <input
                        type="text"
                        required
                        value={propForm.area}
                        onChange={(e) => setPropForm({ ...propForm, area: e.target.value })}
                        placeholder="e.g. New Town"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-sm focus:outline-none focus:border-indigo-600"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Street Address
                      </label>
                      <input
                        type="text"
                        value={propForm.address}
                        onChange={(e) => setPropForm({ ...propForm, address: e.target.value })}
                        placeholder="Building / Street details"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-sm focus:outline-none focus:border-indigo-600"
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-2 sm:col-span-2">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Beds</label>
                        <input
                          type="number"
                          min="0"
                          value={propForm.bedrooms}
                          onChange={(e) => setPropForm({ ...propForm, bedrooms: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Baths</label>
                        <input
                          type="number"
                          min="0"
                          value={propForm.bathrooms}
                          onChange={(e) => setPropForm({ ...propForm, bathrooms: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Sq.Ft</label>
                        <input
                          type="number"
                          min="0"
                          value={propForm.areaSqFt}
                          onChange={(e) => setPropForm({ ...propForm, areaSqFt: e.target.value })}
                          placeholder="1450"
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 text-sm"
                        />
                      </div>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Amenities (comma separated)
                      </label>
                      <input
                        type="text"
                        value={propForm.amenities}
                        onChange={(e) => setPropForm({ ...propForm, amenities: e.target.value })}
                        placeholder="Parking, Lift, Swimming Pool, 24x7 Security"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-sm"
                      />
                    </div>

                    {/* Key Highlights Builder (Point 1, Point 2, ...) */}
                    <div className="sm:col-span-2 space-y-2.5 p-4 rounded-2xl border border-indigo-100 bg-indigo-50/30">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <label className="block text-xs font-bold text-slate-800">
                            Key Highlights (Pinpoint Details)
                          </label>
                          <p className="text-[11px] text-slate-500">
                            Add standout points (e.g. metro distance, corner facing, RERA status).
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={handleAddHighlightPoint}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm shrink-0"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Add Point
                        </button>
                      </div>

                      <div className="space-y-2">
                        {keyHighlights.map((point, idx) => (
                          <div key={idx} className="flex items-center gap-2">
                            <span className="px-2.5 py-2 rounded-xl bg-white border border-slate-200 text-[11px] font-bold text-indigo-700 shrink-0">
                              Point {idx + 1}
                            </span>
                            <input
                              type="text"
                              value={point}
                              onChange={(e) => handleHighlightChange(idx, e.target.value)}
                              placeholder={`Enter highlight point ${idx + 1}...`}
                              className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:border-indigo-600"
                            />
                            <button
                              type="button"
                              onClick={() => handleRemoveHighlightPoint(idx)}
                              className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 shrink-0"
                              title="Remove point"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>

                    {isAgency && subAgents.length > 0 && (
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Assign to Sub-Agent (Optional)
                        </label>
                        <select
                          value={propForm.assignedAgentId}
                          onChange={(e) =>
                            setPropForm({ ...propForm, assignedAgentId: e.target.value })
                          }
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-sm"
                        >
                          <option value="">Unassigned (Agency Direct)</option>
                          {subAgents
                            .filter((a) => !a.isBlocked)
                            .map((a) => (
                              <option key={a._id} value={a._id}>
                                {a.name} ({a.agentId || a.email})
                              </option>
                            ))}
                        </select>
                      </div>
                    )}

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Description *
                      </label>
                      <textarea
                        rows="3"
                        required
                        value={propForm.description}
                        onChange={(e) => setPropForm({ ...propForm, description: e.target.value })}
                        placeholder="Describe property highlights, surroundings, and connectivity..."
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-sm"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="block text-xs font-semibold text-slate-700">
                          Property Photos *
                        </label>
                        <span className="text-[11px] font-bold text-indigo-600">
                          {selectedFiles.length} / 6 selected
                        </span>
                      </div>
                      <label className="flex flex-col items-center justify-center p-5 rounded-2xl border-2 border-dashed border-indigo-300 bg-indigo-50/40 hover:bg-indigo-50 cursor-pointer transition-colors">
                        <ImagePlus className="w-7 h-7 text-indigo-600 mb-1" />
                        <span className="text-xs font-bold text-indigo-700 text-center">
                          Click to add photos (select multiple at once or add one by one, up to 6)
                        </span>
                        <input
                          type="file"
                          multiple
                          accept="image/*"
                          onChange={handleFileChange}
                          className="hidden"
                        />
                      </label>

                      {previewUrls.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-3">
                          {previewUrls.map((url, idx) => (
                            <div key={idx} className="relative group">
                              <img
                                src={url}
                                alt={`Preview ${idx + 1}`}
                                className="w-24 h-18 rounded-xl object-cover border border-slate-200 shadow-sm"
                              />
                              <button
                                type="button"
                                onClick={() => handleRemoveSelectedFile(idx)}
                                className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center shadow hover:bg-rose-700"
                                title="Remove photo"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowAddProperty(false)}
                      className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={creatingProperty}
                      className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm disabled:opacity-60"
                    >
                      {creatingProperty ? 'Uploading...' : 'Submit Property'}
                    </button>
                  </div>
                </form>
              )}

              {properties.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center text-sm text-slate-500">
                  No properties listed yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {properties.map((prop) => (
                    <div
                      key={prop._id}
                      className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm hover:shadow-md transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="flex items-start gap-4">
                        <img
                          src={optimizeImageUrl(prop.images?.[0], 400)}
                          alt={prop.title}
                          className="w-24 h-20 rounded-xl object-cover bg-slate-100 shrink-0"
                        />
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-bold text-slate-900">{prop.title}</h3>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getStatusBadgeClass(
                                prop.approvalStatus
                              )}`}
                            >
                              {prop.approvalStatus}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 mt-1">
                            {prop.location?.area}, {prop.location?.city} •{' '}
                            <strong className="text-[#1E1B4B]">
                              {formatPrice(prop.price, prop.listingType)}
                            </strong>
                          </p>
                          {prop.assignedAgentId && (
                            <p className="text-xs text-indigo-700 font-semibold mt-1">
                              Assigned Agent: {prop.assignedAgentId.name}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {isAgency && subAgents.length > 0 && (
                          <select
                            value={prop.assignedAgentId?._id || ''}
                            onChange={(e) => handleAssignProperty(prop._id, e.target.value)}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold"
                          >
                            <option value="">Unassigned</option>
                            {subAgents.map((a) => (
                              <option key={a._id} value={a._id}>
                                Agent: {a.name}
                              </option>
                            ))}
                          </select>
                        )}
                        <Link
                          to={`/properties/${prop._id}`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-bold hover:bg-indigo-100"
                        >
                          View <ExternalLink className="w-3.5 h-3.5" />
                        </Link>
                        {!isSubAgent && (
                          <button
                            type="button"
                            onClick={() => handleDeleteProperty(prop._id)}
                            className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100"
                            title="Delete property"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ENQUIRIES TAB (Dedicated Inbox for Property Owners & Users with Two-Way Replies) */}
          {activeTab === 'enquiries' && (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-heading text-lg font-extrabold text-slate-900 flex items-center gap-2">
                    <MessageSquare className="w-5 h-5 text-indigo-600" />
                    {isBuyer ? 'My Property Enquiries & Owner Replies' : 'Property Enquiries Inbox'}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {isBuyer
                      ? 'View owner replies to your enquiries and send follow-up messages.'
                      : 'All user enquiries on your listed properties appear here. Reply directly to respond to buyers.'}
                  </p>
                </div>

                {!isBuyer && sentEnquiries.length > 0 && (
                  <div className="inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200/80">
                    <button
                      type="button"
                      onClick={() => setEnquiryScope('received')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                        enquiryScope === 'received'
                          ? 'bg-white text-[#1E1B4B] shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Received ({receivedEnquiries.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setEnquiryScope('sent')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                        enquiryScope === 'sent'
                          ? 'bg-white text-[#1E1B4B] shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Sent by Me ({sentEnquiries.length})
                    </button>
                  </div>
                )}
              </div>

              {displayEnquiries.length === 0 ? (
                <div className="py-12 text-center space-y-2.5 bg-slate-50/70 rounded-2xl border border-dashed border-slate-200">
                  <MessageSquare className="w-8 h-8 text-slate-300 mx-auto" />
                  <p className="text-sm font-semibold text-slate-600">
                    {isBuyer || enquiryScope === 'sent'
                      ? 'You have not sent any property enquiries yet.'
                      : 'No enquiries received on your properties yet.'}
                  </p>
                  <p className="text-xs text-slate-400">
                    {isBuyer || enquiryScope === 'sent'
                      ? 'Open any property listing and send an enquiry message to start a conversation with the owner.'
                      : 'When users submit an enquiry on your approved properties, it will show up here for instant reply.'}
                  </p>
                  {(isBuyer || enquiryScope === 'sent') && (
                    <Link
                      to="/"
                      className="inline-block mt-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
                    >
                      Browse Properties
                    </Link>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  {displayEnquiries.map((lead) => {
                    const isSelfSender =
                      (lead.buyerId?._id || lead.buyerId)?.toString() === userIdStr;
                    const hostPerson = lead.assignedAgentId || lead.sellerId;

                    return (
                      <div
                        key={lead._id}
                        className="p-4 sm:p-5 rounded-2xl border border-slate-200/90 bg-slate-50/50 space-y-3.5"
                      >
                        <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                          <div className="flex items-start gap-3 min-w-0">
                            {lead.propertyId?.images?.[0] && (
                              <Link
                                to={`/properties/${lead.propertyId._id}`}
                                className="shrink-0"
                              >
                                <img
                                  src={optimizeImageUrl(lead.propertyId.images[0], 400)}
                                  alt={lead.propertyId.title}
                                  className="w-16 h-14 rounded-xl object-cover border border-slate-200"
                                />
                              </Link>
                            )}
                            <div className="space-y-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <Link
                                  to={`/properties/${lead.propertyId?._id}`}
                                  className="text-sm font-extrabold text-[#1E1B4B] hover:text-indigo-600 hover:underline truncate"
                                >
                                  {lead.propertyId?.title || 'Property'}
                                </Link>
                                <span
                                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${getStatusBadgeClass(
                                    lead.status
                                  )}`}
                                >
                                  {lead.status}
                                </span>
                                {lead.partnerCode && (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                                    <Share2 className="w-3 h-3 text-amber-600" />
                                    Referred via Partner: {lead.partnerCode}
                                  </span>
                                )}
                              </div>
                              {lead.propertyId?.location && (
                                <p className="text-[11px] text-slate-500">
                                  {lead.propertyId.location.area}, {lead.propertyId.location.city} •{' '}
                                  <span className="font-semibold text-slate-700">
                                    {formatPrice(lead.propertyId.price, lead.propertyId.listingType)}
                                  </span>
                                </p>
                              )}
                              <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-semibold text-slate-600 pt-0.5">
                                <span>Offer Budget: {formatPrice(lead.budget, lead.propertyId?.listingType)}</span>
                                {isSelfSender ? (
                                  <span>
                                    Property Owner: {hostPerson?.companyName || hostPerson?.name} (
                                    {lead.assignedAgentId ? 'Assigned Agent' : lead.sellerId?.role})
                                    {hostPerson?.phone ? ` • ${hostPerson.phone}` : ''}
                                  </span>
                                ) : (
                                  <span>
                                    Enquirer: {lead.buyerId?.name}
                                    {lead.buyerId?.phone ? ` (${lead.buyerId.phone})` : ''}
                                    {lead.buyerId?.email ? ` • ${lead.buyerId.email}` : ''}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          {!isSelfSender && !isBuyer && (
                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              {isAgency && subAgents.length > 0 && (
                                <select
                                  value={lead.assignedAgentId?._id || ''}
                                  onChange={(e) => handleAssignLead(lead._id, e.target.value)}
                                  className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold"
                                >
                                  <option value="">Assign Agent...</option>
                                  {subAgents.map((a) => (
                                    <option key={a._id} value={a._id}>
                                      {a.name}
                                    </option>
                                  ))}
                                </select>
                              )}

                              <select
                                value={lead.status}
                                onChange={(e) => handleLeadStageChange(lead._id, e.target.value)}
                                className="px-3 py-1.5 rounded-xl border border-indigo-200 bg-white text-xs font-bold text-indigo-700 focus:outline-none"
                              >
                                {LEAD_STAGES.map((stage) => (
                                  <option key={stage} value={stage}>
                                    Stage: {stage}
                                  </option>
                                ))}
                              </select>
                            </div>
                          )}
                        </div>

                        {/* Initial Enquiry Message */}
                        <div className="bg-white p-3.5 rounded-xl border border-slate-200/90 space-y-1">
                          <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            <span>
                              {isSelfSender ? 'Your Enquiry Message' : `Enquiry from ${lead.buyerId?.name || 'User'}`}
                            </span>
                            <span>
                              {lead.createdAt ? new Date(lead.createdAt).toLocaleString() : ''}
                            </span>
                          </div>
                          <p className="text-xs sm:text-sm text-slate-800 font-medium">
                            &ldquo;{lead.message}&rdquo;
                          </p>
                        </div>

                        {/* Replies Conversation */}
                        {lead.replies && lead.replies.length > 0 ? (
                          <div className="space-y-2 pl-3 border-l-2 border-indigo-200">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                              Replies ({lead.replies.length})
                            </p>
                            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                              {lead.replies.map((rep, idx) => {
                                const isFromEnquirer =
                                  rep.senderId?.toString() ===
                                  (lead.buyerId?._id || lead.buyerId)?.toString();
                                return (
                                  <div
                                    key={rep._id || idx}
                                    className={`p-3 rounded-xl border text-xs ${
                                      isFromEnquirer
                                        ? 'bg-indigo-50/70 border-indigo-200/80'
                                        : 'bg-emerald-50/80 border-emerald-200'
                                    }`}
                                  >
                                    <div className="flex items-center justify-between gap-2 mb-1">
                                      <div className="flex items-center gap-1.5">
                                        <span className="font-bold text-slate-900">
                                          {rep.senderName}
                                        </span>
                                        <span
                                          className={`px-1.5 py-0.2 rounded text-[10px] font-bold border ${getRoleBadgeClass(
                                            rep.senderRole
                                          )}`}
                                        >
                                          {isFromEnquirer ? 'Enquirer' : `Owner (${rep.senderRole})`}
                                        </span>
                                      </div>
                                      <span className="text-[10px] text-slate-400">
                                        {rep.createdAt
                                          ? new Date(rep.createdAt).toLocaleString()
                                          : ''}
                                      </span>
                                    </div>
                                    <p className="text-slate-800">{rep.text}</p>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        ) : (
                          !isSelfSender && (
                            <p className="text-[11px] font-semibold text-amber-700 bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-200 inline-block">
                              New enquiry — send your reply below!
                            </p>
                          )
                        )}

                        {/* Inline Reply Form */}
                        <form
                          onSubmit={(e) => handleSendLeadReply(e, lead._id)}
                          className="flex gap-2 pt-1"
                        >
                          <input
                            type="text"
                            value={replyTexts[lead._id] || ''}
                            onChange={(e) =>
                              setReplyTexts((prev) => ({ ...prev, [lead._id]: e.target.value }))
                            }
                            placeholder={
                              isSelfSender
                                ? 'Write a follow-up message to the property owner...'
                                : 'Write your reply to this user enquiry...'
                            }
                            className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                          />
                          <button
                            type="submit"
                            disabled={sendingReplyId === lead._id}
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shrink-0 disabled:opacity-50 transition-colors"
                          >
                            <Send className="w-3.5 h-3.5" />
                            {sendingReplyId === lead._id ? 'Sending...' : 'Send Reply'}
                          </button>
                        </form>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* LEADS & INQUIRIES TAB (Interactive Kanban + Table Toggle + Two-Way Replies) */}
          {activeTab === 'leads' && (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-heading text-lg font-extrabold text-slate-900">
                    {isBuyer ? 'My Property Inquiries & Seller Replies' : 'Interactive Lead Pipeline'}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {isBuyer
                      ? 'View replies from property sellers/agents and send follow-up messages.'
                      : 'Advance buyer leads across pipeline stages and reply directly.'}
                  </p>
                </div>

                {!isBuyer && (
                  <div className="inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200/80">
                    <button
                      type="button"
                      onClick={() => setLeadViewMode('kanban')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                        leadViewMode === 'kanban'
                          ? 'bg-white text-[#1E1B4B] shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Columns3 className="w-3.5 h-3.5" />
                      Kanban Board
                    </button>
                    <button
                      type="button"
                      onClick={() => setLeadViewMode('table')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                        leadViewMode === 'table'
                          ? 'bg-white text-[#1E1B4B] shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Table2 className="w-3.5 h-3.5" />
                      Detailed List
                    </button>
                  </div>
                )}
              </div>

              {receivedEnquiries.length === 0 ? (
                <div className="py-10 text-center space-y-2">
                  <p className="text-sm text-slate-500">No leads found yet.</p>
                  {isBuyer && (
                    <Link
                      to="/"
                      className="inline-block px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
                    >
                      Browse Properties
                    </Link>
                  )}
                </div>
              ) : !isBuyer && leadViewMode === 'kanban' ? (
                /* KANBAN BOARD VIEW FOR SELLERS/AGENTS/ADMINS */
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3.5">
                  {LEAD_STAGES.map((stage, stageIdx) => {
                    const stageLeads = receivedEnquiries.filter((l) => l.status === stage);
                    const nextStage = LEAD_STAGES[stageIdx + 1];

                    return (
                      <div
                        key={stage}
                        className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3 flex flex-col gap-3 min-h-[260px]"
                      >
                        <div className="flex items-center justify-between px-1">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${getStatusBadgeClass(
                              stage
                            )}`}
                          >
                            {stage}
                          </span>
                          <span className="text-xs font-bold text-slate-500">
                            {stageLeads.length}
                          </span>
                        </div>

                        <div className="space-y-2.5">
                          {stageLeads.length === 0 ? (
                            <p className="text-[11px] text-slate-400 text-center py-6">
                              No leads in {stage}
                            </p>
                          ) : (
                            stageLeads.map((lead) => (
                              <div
                                key={lead._id}
                                className="bg-white rounded-xl border border-slate-200/90 p-3 shadow-sm space-y-2"
                              >
                                <Link
                                  to={`/properties/${lead.propertyId?._id}`}
                                  className="text-xs font-bold text-[#1E1B4B] hover:text-indigo-600 line-clamp-1"
                                >
                                  {lead.propertyId?.title || 'Property'}
                                </Link>
                                {lead.partnerCode && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                                    Referred via Partner: {lead.partnerCode}
                                  </span>
                                )}
                                <p className="text-[11px] font-semibold text-slate-700">
                                  {lead.buyerId?.name}
                                </p>
                                <p className="text-[11px] font-bold text-emerald-700">
                                  Budget: {formatPrice(lead.budget)}
                                </p>
                                <p className="text-[11px] text-slate-500 line-clamp-2">
                                  &ldquo;{lead.message}&rdquo;
                                </p>

                                {lead.replies?.length > 0 && (
                                  <p className="text-[10px] font-semibold text-indigo-600">
                                    {lead.replies.length}{' '}
                                    {lead.replies.length === 1 ? 'reply' : 'replies'}
                                  </p>
                                )}

                                {isAgency && subAgents.length > 0 && (
                                  <select
                                    value={lead.assignedAgentId?._id || ''}
                                    onChange={(e) => handleAssignLead(lead._id, e.target.value)}
                                    className="w-full px-2 py-1 rounded-lg border border-slate-200 bg-slate-50 text-[10px] font-semibold"
                                  >
                                    <option value="">Assign Agent...</option>
                                    {subAgents.map((a) => (
                                      <option key={a._id} value={a._id}>
                                        {a.name}
                                      </option>
                                    ))}
                                  </select>
                                )}

                                <div className="flex items-center gap-1.5 pt-1 border-t border-slate-100">
                                  {nextStage && (
                                    <button
                                      type="button"
                                      onClick={() => handleLeadStageChange(lead._id, nextStage)}
                                      className="flex-1 py-1 px-2 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[10px] font-bold transition-colors truncate"
                                      title={`Move to ${nextStage}`}
                                    >
                                      → {nextStage}
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => setLeadViewMode('table')}
                                    className="py-1 px-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-semibold"
                                  >
                                    Reply
                                  </button>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                /* DETAILED LIST / TABLE VIEW WITH FULL CONVERSATION THREAD */
                <div className="space-y-4">
                  {receivedEnquiries.map((lead) => (
                    <div
                      key={lead._id}
                      className="p-4 rounded-2xl border border-slate-200/80 bg-slate-50/50 space-y-3"
                    >
                      <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              to={`/properties/${lead.propertyId?._id}`}
                              className="text-sm font-bold text-[#1E1B4B] hover:text-indigo-600 hover:underline"
                            >
                              {lead.propertyId?.title || 'Property'}
                            </Link>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${getStatusBadgeClass(
                                lead.status
                              )}`}
                            >
                              {lead.status}
                            </span>
                            {lead.partnerCode && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                                <Share2 className="w-3 h-3 text-amber-600" />
                                Referred via Partner: {lead.partnerCode}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-800 bg-white px-3 py-2 rounded-xl border border-slate-200 inline-block">
                            <span className="font-bold text-slate-500 mr-1.5">Initial Inquiry:</span>
                            &ldquo;{lead.message}&rdquo;
                          </p>
                          <div className="flex flex-wrap gap-3 text-[11px] font-semibold text-slate-500 pt-1">
                            <span>Budget: {formatPrice(lead.budget)}</span>
                            {isBuyer ? (
                              <span>
                                Host: {lead.assignedAgentId?.name || lead.sellerId?.name} (
                                {lead.assignedAgentId ? 'Assigned Agent' : lead.sellerId?.role})
                              </span>
                            ) : (
                              <span>
                                Buyer: {lead.buyerId?.name} ({lead.buyerId?.phone})
                              </span>
                            )}
                            {!isBuyer && lead.assignedAgentId && (
                              <span className="text-indigo-700">
                                Agent: {lead.assignedAgentId.name}
                              </span>
                            )}
                          </div>
                        </div>

                        {!isBuyer && (
                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {isAgency && subAgents.length > 0 && (
                              <select
                                value={lead.assignedAgentId?._id || ''}
                                onChange={(e) => handleAssignLead(lead._id, e.target.value)}
                                className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold"
                              >
                                <option value="">Assign Agent...</option>
                                {subAgents.map((a) => (
                                  <option key={a._id} value={a._id}>
                                    {a.name}
                                  </option>
                                ))}
                              </select>
                            )}

                            <select
                              value={lead.status}
                              onChange={(e) => handleLeadStageChange(lead._id, e.target.value)}
                              className="px-3 py-1.5 rounded-xl border border-indigo-200 bg-white text-xs font-bold text-indigo-700 focus:outline-none"
                            >
                              {LEAD_STAGES.map((stage) => (
                                <option key={stage} value={stage}>
                                  Stage: {stage}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>

                      {lead.replies && lead.replies.length > 0 && (
                        <div className="pt-2 border-t border-slate-200/80 space-y-2">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            Conversation ({lead.replies.length})
                          </p>
                          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                            {lead.replies.map((rep, idx) => {
                              const isFromBuyer = rep.senderRole === 'Buyer';
                              return (
                                <div
                                  key={rep._id || idx}
                                  className={`p-3 rounded-xl border text-xs ${
                                    isFromBuyer
                                      ? 'bg-indigo-50/60 border-indigo-200/80'
                                      : 'bg-emerald-50/70 border-emerald-200/80'
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-2 mb-1">
                                    <div className="flex items-center gap-1.5">
                                      <span className="font-bold text-slate-900">
                                        {rep.senderName}
                                      </span>
                                      <span
                                        className={`px-1.5 py-0.2 rounded text-[10px] font-bold border ${getRoleBadgeClass(
                                          rep.senderRole
                                        )}`}
                                      >
                                        {rep.senderRole}
                                      </span>
                                    </div>
                                    <span className="text-[10px] text-slate-400">
                                      {rep.createdAt
                                        ? new Date(rep.createdAt).toLocaleString()
                                        : ''}
                                    </span>
                                  </div>
                                  <p className="text-slate-700">{rep.text}</p>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      <form
                        onSubmit={(e) => handleSendLeadReply(e, lead._id)}
                        className="flex gap-2 pt-1"
                      >
                        <input
                          type="text"
                          value={replyTexts[lead._id] || ''}
                          onChange={(e) =>
                            setReplyTexts((prev) => ({ ...prev, [lead._id]: e.target.value }))
                          }
                          placeholder={
                            isBuyer
                              ? 'Write a follow-up message to the seller...'
                              : 'Write a reply to this buyer inquiry...'
                          }
                          className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium focus:outline-none focus:border-indigo-600"
                        />
                        <button
                          type="submit"
                          disabled={sendingReplyId === lead._id}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shrink-0 disabled:opacity-50"
                        >
                          <Send className="w-3.5 h-3.5" />
                          {sendingReplyId === lead._id ? 'Sending...' : 'Reply'}
                        </button>
                      </form>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* SITE VISITS TAB */}
          {activeTab === 'visits' && (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-heading text-lg font-extrabold text-slate-900">
                    Site Visit Schedule &amp; Conflict Guard
                  </h2>
                  <p className="text-xs text-slate-500">
                    Confirming a visit automatically prevents overlapping property or agent slots.
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  {['All', 'Active', 'Completed', 'Cancelled'].map((vf) => (
                    <button
                      key={vf}
                      type="button"
                      onClick={() => setVisitFilter(vf)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                        visitFilter === vf
                          ? 'bg-[#1E1B4B] text-white shadow-sm'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {vf}
                    </button>
                  ))}
                </div>
              </div>

              {visitConflictAlert && (
                <div className="p-4 rounded-2xl bg-rose-50 border border-rose-300 text-rose-900 flex items-start gap-2.5">
                  <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                  <div className="text-xs">
                    <p className="font-extrabold">409 Conflict — Double-Booking Prevented</p>
                    <p className="mt-0.5">{visitConflictAlert}</p>
                  </div>
                </div>
              )}

              {filteredVisits.length === 0 ? (
                <p className="text-sm text-slate-500 py-8 text-center">
                  No site visits found in the <strong>{visitFilter}</strong> view.
                </p>
              ) : (
                <div className="space-y-3">
                  {filteredVisits.map((visit) => (
                    <div
                      key={visit._id}
                      className="p-4 rounded-2xl border border-slate-200/80 bg-slate-50/50 flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            to={`/properties/${visit.propertyId?._id}`}
                            className="text-sm font-bold text-slate-900 hover:text-indigo-600"
                          >
                            {visit.propertyId?.title}
                          </Link>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${getStatusBadgeClass(
                              visit.status
                            )}`}
                          >
                            {visit.status}
                          </span>
                          {visit.partnerCode && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                              <Share2 className="w-3 h-3 text-amber-600" />
                              Referred via Partner: {visit.partnerCode}
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-semibold text-indigo-600">
                          Date: {visit.visitDate} • Slot: {visit.timeSlot}
                        </p>
                        <p className="text-xs text-slate-600">
                          {isBuyer
                            ? `Host: ${visit.assignedAgentId?.name || visit.sellerId?.name}`
                            : `Visitor: ${visit.buyerId?.name} (${visit.buyerId?.phone})`}
                        </p>
                        {visit.buyerNotes && (
                          <p className="text-[11px] text-slate-500">Note: {visit.buyerNotes}</p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {!isBuyer ? (
                          <>
                            {visit.status === 'Requested' && (
                              <button
                                type="button"
                                onClick={() => handleVisitStatusChange(visit._id, 'Confirmed')}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Confirm Slot
                              </button>
                            )}
                            {visit.status === 'Confirmed' && (
                              <button
                                type="button"
                                onClick={() => handleVisitStatusChange(visit._id, 'Completed')}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Mark Completed
                              </button>
                            )}
                            {['Requested', 'Confirmed'].includes(visit.status) && (
                              <button
                                type="button"
                                onClick={() => handleVisitStatusChange(visit._id, 'Cancelled')}
                                className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold"
                              >
                                Cancel
                              </button>
                            )}
                          </>
                        ) : (
                          <>
                            {['Requested', 'Confirmed'].includes(visit.status) && (
                              <button
                                type="button"
                                onClick={() => handleVisitStatusChange(visit._id, 'Cancelled')}
                                className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold"
                              >
                                Cancel Visit
                              </button>
                            )}
                            {visit.status === 'Completed' && (
                              <Link
                                to={`/properties/${visit.propertyId?._id}`}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold"
                              >
                                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                                {reviewedPropertyIds.has(
                                  visit.propertyId?._id?.toString() || visit.propertyId?.toString()
                                )
                                  ? 'View Review'
                                  : 'Rate / Review'}
                              </Link>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* MY REVIEWS TAB (Buyers) */}
          {activeTab === 'reviews' && isBuyer && (
            <div className="space-y-5">
              {completedVisitsAwaitingReview.length > 0 && (
                <div className="bg-amber-50/80 rounded-2xl border border-amber-200 p-5 space-y-3">
                  <h3 className="text-sm font-extrabold text-amber-950">
                    Completed Visits Awaiting Your Review ({completedVisitsAwaitingReview.length})
                  </h3>
                  <div className="space-y-2">
                    {completedVisitsAwaitingReview.map((v) => (
                      <div
                        key={v._id}
                        className="p-3 rounded-xl bg-white border border-amber-200 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div>
                          <p className="text-sm font-bold text-slate-900">{v.propertyId?.title}</p>
                          <p className="text-xs text-slate-500">
                            Completed on {v.visitDate} • {v.timeSlot}
                          </p>
                        </div>
                        <Link
                          to={`/properties/${v.propertyId?._id}`}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shadow-sm"
                        >
                          <Star className="w-3.5 h-3.5 fill-white" />
                          Write Verified Review
                        </Link>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
                <div>
                  <h2 className="font-heading text-lg font-extrabold text-slate-900">
                    My Submitted Reviews ({myReviews.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Verified property reviews linked to your completed site visits.
                  </p>
                </div>

                {myReviews.length === 0 ? (
                  <p className="text-sm text-slate-500 py-8 text-center">
                    You have not submitted any verified reviews yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {myReviews.map((rev) => (
                      <div
                        key={rev._id}
                        className="p-4 rounded-2xl border border-slate-200/80 bg-slate-50/60 space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Link
                            to={`/properties/${rev.propertyId?._id}`}
                            className="text-sm font-bold text-[#1E1B4B] hover:text-indigo-600 hover:underline"
                          >
                            {rev.propertyId?.title}
                          </Link>
                          <div className="flex items-center gap-0.5">
                            {[1, 2, 3, 4, 5].map((s) => (
                              <Star
                                key={s}
                                className={`w-4 h-4 ${
                                  s <= rev.rating
                                    ? 'text-amber-500 fill-amber-400'
                                    : 'text-slate-300'
                                }`}
                              />
                            ))}
                          </div>
                        </div>
                        <p className="text-xs text-emerald-700 font-semibold">
                          Verified Visit Date: {rev.visitId?.visitDate || 'Completed'}
                        </p>
                        <p className="text-sm text-slate-700">{rev.comment}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* CHANNEL PARTNER: BUILDER PROJECTS TO PROMOTE TAB */}
          {activeTab === 'promote' && isChannelPartner && (() => {
            const q = projectSearch.trim().toLowerCase();
            const filteredBuilderProjects = builderProjects.filter((proj) => {
              if (!q) return true;
              return (
                proj.title?.toLowerCase().includes(q) ||
                proj.location?.city?.toLowerCase().includes(q) ||
                proj.location?.area?.toLowerCase().includes(q) ||
                proj.propertyType?.toLowerCase().includes(q) ||
                proj.sellerId?.companyName?.toLowerCase().includes(q) ||
                proj.sellerId?.name?.toLowerCase().includes(q)
              );
            });

            return (
              <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-[11px] font-bold text-amber-800 mb-1.5">
                      <Share2 className="w-3.5 h-3.5 text-amber-600" />
                      Co-Selling &amp; Lead Attribution
                    </span>
                    <h2 className="font-heading text-lg sm:text-xl font-extrabold text-[#1E1B4B]">
                      Builder Projects to Promote ({filteredBuilderProjects.length})
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Copy your personalized referral link ({user?.partnerCode || 'Approved code'}) and share with buyers to automatically capture leads &amp; site visits.
                    </p>
                  </div>

                  <div className="relative w-full sm:w-72">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={projectSearch}
                      onChange={(e) => setProjectSearch(e.target.value)}
                      placeholder="Search project, builder, city..."
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:outline-none focus:bg-white focus:border-indigo-500"
                    />
                  </div>
                </div>

                {filteredBuilderProjects.length === 0 ? (
                  <div className="py-12 text-center bg-slate-50/70 rounded-2xl border border-dashed border-slate-200 space-y-2">
                    <Building2 className="w-8 h-8 text-slate-300 mx-auto" />
                    <p className="text-sm font-semibold text-slate-600">
                      {builderProjects.length === 0
                        ? 'No approved Builder projects available to promote yet.'
                        : 'No Builder projects matched your search.'}
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {filteredBuilderProjects.map((project) => (
                      <div
                        key={project._id}
                        className="rounded-2xl border border-slate-200/90 bg-slate-50/40 overflow-hidden shadow-sm hover:shadow-md hover:border-amber-300 transition-all flex flex-col"
                      >
                        <div className="relative aspect-[16/10] bg-slate-100">
                          <img
                            src={optimizeImageUrl(
                              project.images?.[0] ||
                                'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&fm=webp&q=75',
                              800
                            )}
                            alt={project.title}
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-lg bg-amber-500 text-[#1E1B4B] text-[10px] font-extrabold shadow-sm">
                            Builder Project
                          </span>
                          <span className="absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-lg bg-[#1E1B4B]/90 text-white font-heading text-sm font-extrabold">
                            {formatPrice(project.price, project.listingType)}
                          </span>
                        </div>

                        <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                          <div className="space-y-1">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
                              {project.sellerId?.companyName || project.sellerId?.name || 'Verified Builder'}
                            </p>
                            <h3 className="font-heading text-sm font-extrabold text-[#1E1B4B] line-clamp-1">
                              {project.title}
                            </h3>
                            <p className="text-xs text-slate-500 truncate">
                              {project.location?.area}, {project.location?.city} • {project.propertyType} ({project.listingType})
                            </p>
                          </div>

                          <div className="flex items-center gap-2 pt-2 border-t border-slate-200/80">
                            <button
                              type="button"
                              onClick={() => handleCopyPartnerLink(project._id)}
                              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#1E1B4B] text-xs font-extrabold shadow-sm transition-colors"
                            >
                              <Copy className="w-3.5 h-3.5" />
                              Copy Partner Share Link
                            </button>
                            <Link
                              to={`/property/${project._id}`}
                              className="inline-flex items-center justify-center p-2 rounded-xl bg-white hover:bg-indigo-50 text-indigo-700 border border-slate-200 transition-colors"
                              title="View Property Details"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </Link>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}

          {/* AGENCY SUB-AGENTS TAB */}
          {activeTab === 'team' && isAgency && (() => {
            const effectiveAgencyCode = agencyCode || user?.agencyCode || '';
            const totalAssignedProps = subAgents.reduce(
              (sum, a) => sum + (a.assignedPropertiesCount || 0),
              0
            );
            const totalAssignedLeads = subAgents.reduce(
              (sum, a) => sum + (a.assignedLeadsCount || 0),
              0
            );
            const q = agentSearch.trim().toLowerCase();
            const filteredSubAgents = subAgents.filter((agent) => {
              if (!q) return true;
              return (
                agent.name?.toLowerCase().includes(q) ||
                agent.email?.toLowerCase().includes(q) ||
                agent.phone?.toLowerCase().includes(q) ||
                agent.agentId?.toLowerCase().includes(q) ||
                agent.agencyCode?.toLowerCase().includes(q)
              );
            });

            return (
              <div className="space-y-6">
                {/* Luxury Agency Code & Team Summary Hero */}
                <div className="bg-gradient-to-br from-[#1E1B4B] via-indigo-950 to-indigo-900 text-white rounded-3xl p-6 shadow-md border border-indigo-800/60">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                    <div className="space-y-2">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                        <Users className="w-3.5 h-3.5" />
                        Sub-Agency Management
                      </span>
                      <h2 className="font-heading text-xl sm:text-2xl font-extrabold">
                        {user?.companyName || user?.name} — Sub-Agent Team
                      </h2>
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <span className="text-xs text-indigo-200">Official Agency Code:</span>
                        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/15 border border-white/20">
                          <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                          <span className="font-mono text-sm font-extrabold tracking-wider text-white">
                            {effectiveAgencyCode || 'Generating...'}
                          </span>
                          {effectiveAgencyCode && (
                            <button
                              type="button"
                              onClick={() => handleCopyCode(effectiveAgencyCode)}
                              className="p-1 rounded-lg hover:bg-white/20 text-indigo-100 hover:text-white transition-colors"
                              title="Copy Agency Code"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-3 shrink-0">
                      <div className="px-4 py-3 rounded-2xl bg-white/10 border border-white/15 text-center">
                        <p className="font-heading text-2xl font-extrabold text-white">
                          {subAgents.length}
                        </p>
                        <p className="text-[11px] font-semibold text-indigo-200">Sub-Agents</p>
                      </div>
                      <div className="px-4 py-3 rounded-2xl bg-white/10 border border-white/15 text-center">
                        <p className="font-heading text-2xl font-extrabold text-amber-300">
                          {totalAssignedProps}
                        </p>
                        <p className="text-[11px] font-semibold text-indigo-200">Total Properties</p>
                      </div>
                      <div className="px-4 py-3 rounded-2xl bg-white/10 border border-white/15 text-center">
                        <p className="font-heading text-2xl font-extrabold text-emerald-300">
                          {totalAssignedLeads}
                        </p>
                        <p className="text-[11px] font-semibold text-indigo-200">Assigned Leads</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Add Sub-Agent Card */}
                <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <div>
                      <h3 className="font-heading text-lg font-extrabold text-[#1E1B4B] flex items-center gap-2">
                        <UserPlus className="w-5 h-5 text-indigo-600" />
                        Add Agency Sub-Agent
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Added members are registered under the{' '}
                        <span className="font-bold text-violet-700">Sub-Agent</span> category with
                        a unique <strong>Agent ID</strong> and your agency code{' '}
                        <span className="font-mono font-bold text-indigo-700">
                          ({effectiveAgencyCode || 'Auto'})
                        </span>.
                      </p>
                    </div>
                  </div>

                  <form
                    onSubmit={handleCreateSubAgent}
                    className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
                  >
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g., Rahul Sharma"
                        value={agentForm.name}
                        onChange={(e) => setAgentForm({ ...agentForm, name: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-sm focus:outline-none focus:bg-white focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Email Address *
                      </label>
                      <input
                        type="email"
                        required
                        placeholder="agent@agency.com"
                        value={agentForm.email}
                        onChange={(e) => setAgentForm({ ...agentForm, email: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-sm focus:outline-none focus:bg-white focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        10-Digit Phone *
                      </label>
                      <input
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        required
                        placeholder="9876543210"
                        value={agentForm.phone}
                        onChange={(e) =>
                          setAgentForm({
                            ...agentForm,
                            phone: e.target.value.replace(/\D/g, '').slice(0, 10),
                          })
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-sm focus:outline-none focus:bg-white focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Agent ID *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g., AGT-101"
                        value={agentForm.agentId}
                        onChange={(e) =>
                          setAgentForm({
                            ...agentForm,
                            agentId: e.target.value.toUpperCase().replace(/\s+/g, ''),
                          })
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl border border-violet-200 bg-violet-50/40 text-sm font-mono font-bold text-violet-900 uppercase focus:outline-none focus:bg-white focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Password *
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="password"
                          minLength={6}
                          required
                          placeholder="Min 6 chars"
                          value={agentForm.password}
                          onChange={(e) => setAgentForm({ ...agentForm, password: e.target.value })}
                          className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-sm focus:outline-none focus:bg-white focus:border-indigo-500"
                        />
                        <button
                          type="submit"
                          disabled={creatingAgent || user.approvalStatus !== 'Approved'}
                          className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shrink-0 shadow-sm disabled:opacity-50 transition-colors"
                        >
                          {creatingAgent ? '...' : 'Add'}
                        </button>
                      </div>
                    </div>
                  </form>
                </div>

                {/* Sub-Agency Directory List */}
                <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="font-heading text-lg font-extrabold text-[#1E1B4B]">
                        Sub-Agency Members ({filteredSubAgents.length})
                      </h3>
                      <p className="text-xs text-slate-500">
                        Complete directory of Sub-Agents with contact details, Agency Code, and property portfolio counts.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <div className="relative flex-1 sm:w-64">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={agentSearch}
                          onChange={(e) => setAgentSearch(e.target.value)}
                          placeholder="Search name, agent ID, phone, email, code..."
                          className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:outline-none focus:bg-white focus:border-indigo-500"
                        />
                      </div>

                      <div className="inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200/80">
                        <button
                          type="button"
                          onClick={() => setAgentViewMode('cards')}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                            agentViewMode === 'cards'
                              ? 'bg-white text-[#1E1B4B] shadow-sm'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          Cards
                        </button>
                        <button
                          type="button"
                          onClick={() => setAgentViewMode('table')}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                            agentViewMode === 'table'
                              ? 'bg-white text-[#1E1B4B] shadow-sm'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          Table
                        </button>
                      </div>
                    </div>
                  </div>

                  {filteredSubAgents.length === 0 ? (
                    <div className="py-12 text-center bg-slate-50/70 rounded-2xl border border-dashed border-slate-200 space-y-2">
                      <Users className="w-8 h-8 text-slate-300 mx-auto" />
                      <p className="text-sm font-semibold text-slate-600">
                        {subAgents.length === 0
                          ? 'No sub-agents added to your agency yet.'
                          : 'No sub-agents match your search.'}
                      </p>
                      <p className="text-xs text-slate-400">
                        Use the form above to onboard sub-agents with an Agency Code.
                      </p>
                    </div>
                  ) : agentViewMode === 'cards' ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                      {filteredSubAgents.map((agent) => (
                        <div
                          key={agent._id}
                          className={`group rounded-2xl border p-5 shadow-sm transition-all space-y-4 ${
                            agent.isBlocked
                              ? 'border-rose-300 bg-rose-50/40'
                              : 'border-slate-200/90 bg-gradient-to-b from-white to-slate-50/60 hover:shadow-md hover:border-indigo-300'
                          }`}
                        >
                          {/* Top Profile Row */}
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              {agent.profilePicture ? (
                                <img
                                  src={optimizeImageUrl(agent.profilePicture, 200)}
                                  alt={agent.name}
                                  className="w-11 h-11 rounded-2xl object-cover border border-indigo-200 shrink-0"
                                />
                              ) : (
                                <div
                                  className={`w-11 h-11 rounded-2xl text-white font-heading font-extrabold text-sm flex items-center justify-center shrink-0 shadow-sm ${
                                    agent.isBlocked ? 'bg-rose-700' : 'bg-[#1E1B4B]'
                                  }`}
                                >
                                  {agent.name?.charAt(0).toUpperCase()}
                                </div>
                              )}
                              <div className="min-w-0">
                                <h4 className="font-heading text-sm font-extrabold text-[#1E1B4B] truncate">
                                  {agent.name}
                                </h4>
                                <div className="flex flex-wrap items-center gap-1.5 mt-1">
                                  <span
                                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${getRoleBadgeClass(
                                      'Sub-Agent'
                                    )}`}
                                  >
                                    Sub-Agent
                                  </span>
                                  {agent.isBlocked ? (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                                      <Ban className="w-2.5 h-2.5" />
                                      Blocked
                                    </span>
                                  ) : (
                                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                      {agent.approvalStatus}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Agent ID & Agency Code Pills */}
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-violet-50 border border-violet-200/80">
                              <span className="text-[11px] font-semibold text-violet-700">
                                Agent ID:
                              </span>
                              <div className="flex items-center gap-1.5">
                                <span className="font-mono text-xs font-extrabold text-violet-950">
                                  {agent.agentId || '—'}
                                </span>
                                {agent.agentId && (
                                  <button
                                    type="button"
                                    onClick={() => handleCopyCode(agent.agentId, 'Agent ID')}
                                    className="p-0.5 rounded hover:bg-violet-100 text-violet-700 transition-colors"
                                    title="Copy Agent ID"
                                  >
                                    <Copy className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-indigo-50/80 border border-indigo-200/70">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <KeyRound className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                                <span className="text-[11px] font-semibold text-indigo-700">
                                  Agency Code:
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <span className="font-mono text-xs font-extrabold text-[#1E1B4B] truncate">
                                  {agent.agencyCode || effectiveAgencyCode}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleCopyCode(agent.agencyCode || effectiveAgencyCode, 'Agency Code')
                                  }
                                  className="p-0.5 rounded hover:bg-indigo-100 text-indigo-600 transition-colors shrink-0"
                                  title="Copy Agency Code"
                                >
                                  <Copy className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          </div>

                          {/* Contact Details */}
                          <div className="space-y-1.5 text-xs text-slate-600">
                            <p className="flex items-center gap-2">
                              <Phone className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              <span className="font-semibold text-slate-800">{agent.phone}</span>
                            </p>
                            <p className="flex items-center gap-2 min-w-0">
                              <Mail className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                              <span className="truncate">{agent.email}</span>
                            </p>
                          </div>

                          {/* Bottom Metrics Row */}
                          <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-slate-200/80">
                            <div className="px-3 py-2 rounded-xl bg-indigo-50/70 border border-indigo-100 text-center">
                              <p className="font-heading text-lg font-extrabold text-[#1E1B4B]">
                                {agent.assignedPropertiesCount || 0}
                              </p>
                              <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">
                                Total Properties
                              </p>
                            </div>
                            <div className="px-3 py-2 rounded-xl bg-emerald-50/70 border border-emerald-100 text-center">
                              <p className="font-heading text-lg font-extrabold text-emerald-800">
                                {agent.assignedLeadsCount || 0}
                              </p>
                              <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                                Active Leads
                              </p>
                            </div>
                          </div>

                          {/* Agency Control Actions: Block/Unblock & Remove */}
                          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200/80">
                            <button
                              type="button"
                              disabled={managingAgentId === agent._id}
                              onClick={() => handleToggleBlockSubAgent(agent)}
                              className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold border transition-colors disabled:opacity-50 ${
                                agent.isBlocked
                                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600'
                                  : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200'
                              }`}
                            >
                              {agent.isBlocked ? (
                                <>
                                  <Unlock className="w-3.5 h-3.5" />
                                  Unblock
                                </>
                              ) : (
                                <>
                                  <Ban className="w-3.5 h-3.5" />
                                  Block
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              disabled={managingAgentId === agent._id}
                              onClick={() => handleRemoveSubAgent(agent)}
                              className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 transition-colors disabled:opacity-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Remove
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="overflow-x-auto rounded-2xl border border-slate-200">
                      <table className="w-full text-left border-collapse min-w-[820px]">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                            <th className="py-3.5 px-4">Sub-Agent</th>
                            <th className="py-3.5 px-4">Agent ID</th>
                            <th className="py-3.5 px-4">Category &amp; Status</th>
                            <th className="py-3.5 px-4">Agency Code</th>
                            <th className="py-3.5 px-4">Phone</th>
                            <th className="py-3.5 px-4">Email</th>
                            <th className="py-3.5 px-4 text-center">Properties</th>
                            <th className="py-3.5 px-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                          {filteredSubAgents.map((agent) => (
                            <tr
                              key={agent._id}
                              className={
                                agent.isBlocked ? 'bg-rose-50/50' : 'hover:bg-slate-50/80'
                              }
                            >
                              <td className="py-3.5 px-4 font-bold text-[#1E1B4B]">
                                {agent.name}
                              </td>
                              <td className="py-3.5 px-4">
                                <span className="inline-block px-2 py-0.5 rounded-lg bg-violet-50 border border-violet-200 text-violet-900 font-mono text-xs font-bold">
                                  {agent.agentId || '—'}
                                </span>
                              </td>
                              <td className="py-3.5 px-4">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span
                                    className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${getRoleBadgeClass(
                                      'Sub-Agent'
                                    )}`}
                                  >
                                    Sub-Agent
                                  </span>
                                  {agent.isBlocked && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                                      <Ban className="w-2.5 h-2.5" />
                                      Blocked
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="py-3.5 px-4">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleCopyCode(agent.agencyCode || effectiveAgencyCode, 'Agency Code')
                                  }
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-800 font-mono text-xs font-bold hover:bg-indigo-100 transition-colors"
                                  title="Click to copy"
                                >
                                  {agent.agencyCode || effectiveAgencyCode}
                                  <Copy className="w-3 h-3" />
                                </button>
                              </td>
                              <td className="py-3.5 px-4 font-medium text-slate-700">
                                {agent.phone}
                              </td>
                              <td className="py-3.5 px-4 text-slate-600">{agent.email}</td>
                              <td className="py-3.5 px-4 text-center font-extrabold text-indigo-700">
                                {agent.assignedPropertiesCount || 0}
                              </td>
                              <td className="py-3.5 px-4 text-right">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    disabled={managingAgentId === agent._id}
                                    onClick={() => handleToggleBlockSubAgent(agent)}
                                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-colors disabled:opacity-50 ${
                                      agent.isBlocked
                                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600'
                                        : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200'
                                    }`}
                                  >
                                    {agent.isBlocked ? 'Unblock' : 'Block'}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={managingAgentId === agent._id}
                                    onClick={() => handleRemoveSubAgent(agent)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 transition-colors disabled:opacity-50"
                                  >
                                    Remove
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}
        </section>
      </div>
    </div>
  );
}
