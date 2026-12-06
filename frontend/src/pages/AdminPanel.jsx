import { Fragment, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Ban,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  KeyRound,
  Mail,
  MessageSquare,
  Phone,
  Search,
  ShieldCheck,
  Trash2,
  Unlock,
  UserPlus,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import {
  ALL_ROLES,
  formatPrice,
  getPropertySellerLabel,
  getRoleBadgeClass,
  getStatusBadgeClass,
  getUserRoleLabel,
  optimizeImageUrl,
} from '../utils/formatters';
import {
  fetchAdminBundle,
  getAdminCacheKey,
  getCached,
  invalidateCachePrefix,
  setCached,
} from '../utils/dataCache';
import { useRealtimeEvent } from '../context/RealtimeContext';

export default function AdminPanel() {
  const { user } = useAuth();
  const isSuperAdmin = user?.role === 'Super Admin';
  const [searchParams] = useSearchParams();
  const paramTab = searchParams.get('tab');
  const initialTab =
    paramTab === 'properties'
      ? 'properties'
      : paramTab === 'messages'
        ? 'messages'
        : paramTab === 'users' && isSuperAdmin
          ? 'users'
          : 'sellers';

  const [activeTab, setActiveTab] = useState(initialTab);
  const [sellerFilter, setSellerFilter] = useState('Pending');
  const [propertyFilter, setPropertyFilter] = useState('Pending');
  const [messageFilter, setMessageFilter] = useState('All');
  const [userRoleFilter, setUserRoleFilter] = useState('All');

  const [sellerSearch, setSellerSearch] = useState('');
  const [propertySearch, setPropertySearch] = useState('');
  const [messageSearch, setMessageSearch] = useState('');
  const [userSearch, setUserSearch] = useState('');
  const [expandedAgencies, setExpandedAgencies] = useState({});

  const adminCacheKey = getAdminCacheKey(user);
  const initialAdminBundle = getCached(adminCacheKey);

  const [sellers, setSellers] = useState(() => initialAdminBundle?.sellers || []);
  const [properties, setProperties] = useState(() => initialAdminBundle?.properties || []);
  const [contactMessages, setContactMessages] = useState(
    () => initialAdminBundle?.contactMessages || []
  );
  const [allUsers, setAllUsers] = useState(() => initialAdminBundle?.allUsers || []);
  const [creatingAdmin, setCreatingAdmin] = useState(false);
  const [adminForm, setAdminForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
  });
  const [stats, setStats] = useState(() => initialAdminBundle?.stats || null);
  const [loading, setLoading] = useState(() => !initialAdminBundle);
  const [processingId, setProcessingId] = useState(null);

  const applyAdminBundle = (bundle) => {
    if (!bundle) return;
    setStats(bundle.stats || null);
    setSellers(bundle.sellers || []);
    setProperties(bundle.properties || []);
    setContactMessages(bundle.contactMessages || []);
    if (isSuperAdmin) {
      setAllUsers(bundle.allUsers || []);
    }
  };

  const fetchAdminData = async ({ silent = false } = {}) => {
    if (!user?._id) return;
    const key = getAdminCacheKey(user);
    const cached = getCached(key);
    if (cached) {
      applyAdminBundle(cached);
      setLoading(false);
    } else if (!silent) {
      setLoading(true);
    }

    try {
      const bundle = await fetchAdminBundle(api, user);
      applyAdminBundle(bundle);
    } catch (error) {
      if (!cached) {
        toast.error(error.response?.data?.message || 'Failed to load admin queue');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const cached = getCached(getAdminCacheKey(user));
    fetchAdminData({ silent: Boolean(cached) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?._id, isSuperAdmin]);

  useRealtimeEvent(({ type }) => {
    if (
      [
        'property:created',
        'property:updated',
        'property:deleted',
        'property:approval_updated',
        'seller:approval_updated',
        'user:registered',
        'user:suspension_updated',
        'user:deleted',
        'admin:users_updated',
        'contact:updated',
        'agency:updated',
        'profile:updated',
        'lead:updated',
        'visit:updated',
      ].includes(type)
    ) {
      fetchAdminData({ silent: true });
    }
  });

  const handleSellerDecision = async (sellerId, decision) => {
    let rejectionReason = '';
    if (decision === 'Rejected') {
      rejectionReason = window.prompt('Optional rejection reason:') || '';
    }
    const prevSellers = sellers;
    const prevStats = stats;
    setSellers((curr) =>
      curr.map((s) =>
        s._id === sellerId ? { ...s, approvalStatus: decision, rejectionReason } : s
      )
    );
    setProcessingId(sellerId);
    try {
      const { data } = await api.patch(`/admin/sellers/${sellerId}/approval`, {
        approvalStatus: decision,
        rejectionReason,
      });
      toast.success(data.message);
      invalidateCachePrefix('properties:list:');
      invalidateCachePrefix('property:detail:');
      fetchAdminData({ silent: true });
    } catch (error) {
      setSellers(prevSellers);
      setStats(prevStats);
      toast.error(error.response?.data?.message || 'Action failed');
    } finally {
      setProcessingId(null);
    }
  };

  const handlePropertyDecision = async (propertyId, decision) => {
    let rejectionReason = '';
    if (decision === 'Rejected') {
      rejectionReason = window.prompt('Optional rejection reason:') || '';
    }
    const prevProps = properties;
    setProperties((curr) =>
      curr.map((p) =>
        p._id === propertyId ? { ...p, approvalStatus: decision, rejectionReason } : p
      )
    );
    setProcessingId(propertyId);
    try {
      const { data } = await api.patch(`/admin/properties/${propertyId}/approval`, {
        approvalStatus: decision,
        rejectionReason,
      });
      toast.success(data.message);
      invalidateCachePrefix('properties:list:');
      invalidateCachePrefix('property:detail:');
      fetchAdminData({ silent: true });
    } catch (error) {
      setProperties(prevProps);
      toast.error(error.response?.data?.message || 'Action failed');
    } finally {
      setProcessingId(null);
    }
  };

  const handleMessageStatus = async (msgId, status) => {
    const prevMessages = contactMessages;
    setContactMessages((curr) =>
      curr.map((m) => (m._id === msgId ? { ...m, status } : m))
    );
    setProcessingId(msgId);
    try {
      const { data } = await api.patch(`/contact/${msgId}`, { status });
      toast.success(data.message);
      fetchAdminData({ silent: true });
    } catch (error) {
      setContactMessages(prevMessages);
      toast.error(error.response?.data?.message || 'Failed to update message status');
    } finally {
      setProcessingId(null);
    }
  };

  const toggleAgencyExpand = (agencyId) => {
    setExpandedAgencies((prev) => ({ ...prev, [agencyId]: !prev[agencyId] }));
  };

  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    setCreatingAdmin(true);
    try {
      const { data } = await api.post('/admin/create-admin', adminForm);
      toast.success(data.message);
      if (data.user) {
        setAllUsers((curr) => [data.user, ...curr]);
      }
      setAdminForm({ name: '', email: '', phone: '', password: '' });
      fetchAdminData({ silent: true });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to create Admin account');
    } finally {
      setCreatingAdmin(false);
    }
  };

  const handleToggleSuspendUser = async (targetUser) => {
    const nextSuspended = !targetUser.isSuspended;
    const prevUsers = allUsers;
    const nextUsers = allUsers.map((u) =>
      u._id === targetUser._id ? { ...u, isSuspended: nextSuspended } : u
    );
    setAllUsers(nextUsers);
    setProcessingId(targetUser._id);
    try {
      const { data } = await api.patch(`/admin/users/${targetUser._id}/suspend`, {
        isSuspended: nextSuspended,
      });
      toast.success(data.message);
      const cacheKey = getAdminCacheKey(user);
      if (cacheKey) {
        const prev = getCached(cacheKey);
        if (prev) setCached(cacheKey, { ...prev, allUsers: nextUsers });
      }
    } catch (error) {
      setAllUsers(prevUsers);
      toast.error(error.response?.data?.message || 'Failed to update user status');
    } finally {
      setProcessingId(null);
    }
  };

  const handleDeleteUser = async (targetUser) => {
    const ok = window.confirm(
      `Permanently delete user "${targetUser.name}" (${targetUser.email})? This cannot be undone.`
    );
    if (!ok) return;
    const prevUsers = allUsers;
    const prevSellers = sellers;
    setAllUsers((curr) => curr.filter((u) => u._id !== targetUser._id));
    setSellers((curr) => curr.filter((s) => s._id !== targetUser._id));
    setProcessingId(targetUser._id);
    try {
      const { data } = await api.delete(`/admin/users/${targetUser._id}`);
      toast.success(data.message);
      invalidateCachePrefix('properties:list:');
      invalidateCachePrefix('property:detail:');
      fetchAdminData({ silent: true });
    } catch (error) {
      setAllUsers(prevUsers);
      setSellers(prevSellers);
      toast.error(error.response?.data?.message || 'Failed to delete account');
    } finally {
      setProcessingId(null);
    }
  };

  const filterOptions =
    activeTab === 'messages'
      ? ['All', 'New', 'In Progress', 'Resolved']
      : activeTab === 'users'
        ? ['All', ...ALL_ROLES]
        : ['Pending', 'Approved', 'Rejected', 'All'];

  const currentFilter =
    activeTab === 'sellers'
      ? sellerFilter
      : activeTab === 'properties'
        ? propertyFilter
        : activeTab === 'users'
          ? userRoleFilter
          : messageFilter;

  const setFilter =
    activeTab === 'sellers'
      ? setSellerFilter
      : activeTab === 'properties'
        ? setPropertyFilter
        : activeTab === 'users'
          ? setUserRoleFilter
          : setMessageFilter;

  const currentSearch =
    activeTab === 'sellers'
      ? sellerSearch
      : activeTab === 'properties'
        ? propertySearch
        : activeTab === 'users'
          ? userSearch
          : messageSearch;

  const setSearch =
    activeTab === 'sellers'
      ? setSellerSearch
      : activeTab === 'properties'
        ? setPropertySearch
        : activeTab === 'users'
          ? setUserSearch
          : setMessageSearch;

  const searchPlaceholder =
    activeTab === 'sellers'
      ? 'Search sellers by Name, Phone, Email, Agency Code, Agent ID, or Company...'
      : activeTab === 'properties'
        ? 'Search listings by Title, City, Area, Seller Name, Phone, or Agency Code...'
        : activeTab === 'users'
          ? 'Search any platform user by Name, Email, Phone, Agency Code, or Partner Code...'
          : 'Search messages by Sender Name, Phone, Email, Subject, or Content...';

  // Filtered Sellers (searches across ALL statuses when query is non-empty; groups sub-agents under Agency dropdown when browsing)
  const displayedSellers = useMemo(() => {
    const q = sellerSearch.trim().toLowerCase();

    if (q) {
      return sellers.filter((seller) => {
        const roleLabel = getUserRoleLabel(seller).toLowerCase();
        const directMatch =
          seller.name?.toLowerCase().includes(q) ||
          seller.email?.toLowerCase().includes(q) ||
          seller.phone?.toLowerCase().includes(q) ||
          seller.agencyCode?.toLowerCase().includes(q) ||
          seller.agentId?.toLowerCase().includes(q) ||
          seller.partnerCode?.toLowerCase().includes(q) ||
          seller.companyName?.toLowerCase().includes(q) ||
          seller.agencyId?.agencyCode?.toLowerCase().includes(q) ||
          seller.agencyId?.name?.toLowerCase().includes(q) ||
          seller.agencyId?.companyName?.toLowerCase().includes(q) ||
          roleLabel.includes(q);

        const subMatch = (seller.subAgents || []).some(
          (sub) =>
            sub.name?.toLowerCase().includes(q) ||
            sub.email?.toLowerCase().includes(q) ||
            sub.phone?.toLowerCase().includes(q) ||
            sub.agentId?.toLowerCase().includes(q) ||
            sub.agencyCode?.toLowerCase().includes(q)
        );

        return directMatch || subMatch;
      });
    }

    const byStatus =
      sellerFilter === 'All'
        ? sellers
        : sellers.filter((s) => s.approvalStatus === sellerFilter);

    const visibleAgencyIds = new Set(
      byStatus.filter((s) => s.role === 'Agency').map((s) => s._id?.toString())
    );

    // Keep sub-agents cleanly under their Agency's expandable dropdown whenever that Agency is visible
    return byStatus.filter((s) => {
      const parentId = s.agencyId?._id?.toString() || s.agencyId?.toString();
      if (s.role === 'Individual Agent' && parentId && visibleAgencyIds.has(parentId)) {
        return false;
      }
      return true;
    });
  }, [sellers, sellerFilter, sellerSearch]);

  const displayedProperties = useMemo(() => {
    const q = propertySearch.trim().toLowerCase();
    const base = q
      ? properties
      : propertyFilter === 'All'
        ? properties
        : properties.filter((p) => p.approvalStatus === propertyFilter);

    if (!q) return base;
    return base.filter(
      (prop) =>
        prop.title?.toLowerCase().includes(q) ||
        prop.location?.city?.toLowerCase().includes(q) ||
        prop.location?.area?.toLowerCase().includes(q) ||
        prop.category?.toLowerCase().includes(q) ||
        prop.propertyType?.toLowerCase().includes(q) ||
        prop.sellerId?.name?.toLowerCase().includes(q) ||
        prop.sellerId?.phone?.toLowerCase().includes(q) ||
        prop.sellerId?.email?.toLowerCase().includes(q) ||
        prop.sellerId?.agencyCode?.toLowerCase().includes(q) ||
        prop.sellerId?.partnerCode?.toLowerCase().includes(q) ||
        prop.agencyId?.agencyCode?.toLowerCase().includes(q) ||
        getPropertySellerLabel(prop).toLowerCase().includes(q)
    );
  }, [properties, propertyFilter, propertySearch]);

  const displayedMessages = useMemo(() => {
    const q = messageSearch.trim().toLowerCase();
    const base = q
      ? contactMessages
      : messageFilter === 'All'
        ? contactMessages
        : contactMessages.filter((m) => m.status === messageFilter);

    if (!q) return base;
    return base.filter(
      (msg) =>
        msg.name?.toLowerCase().includes(q) ||
        msg.email?.toLowerCase().includes(q) ||
        msg.phone?.toLowerCase().includes(q) ||
        msg.subject?.toLowerCase().includes(q) ||
        msg.message?.toLowerCase().includes(q)
    );
  }, [contactMessages, messageFilter, messageSearch]);

  const displayedUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    const base =
      userRoleFilter === 'All'
        ? allUsers
        : allUsers.filter((u) => u.role === userRoleFilter);

    if (!q) return base;
    return base.filter(
      (u) =>
        u.name?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q) ||
        u.phone?.toLowerCase().includes(q) ||
        u.agencyCode?.toLowerCase().includes(q) ||
        u.partnerCode?.toLowerCase().includes(q) ||
        u.agentId?.toLowerCase().includes(q) ||
        u.companyName?.toLowerCase().includes(q) ||
        getUserRoleLabel(u).toLowerCase().includes(q)
    );
  }, [allUsers, userRoleFilter, userSearch]);

  const tabSellerCount = sellers.filter(
    (s) => sellerFilter === 'All' || s.approvalStatus === sellerFilter
  ).length;
  const tabPropertyCount = properties.filter(
    (p) => propertyFilter === 'All' || p.approvalStatus === propertyFilter
  ).length;
  const tabMessageCount = contactMessages.filter(
    (m) => messageFilter === 'All' || m.status === messageFilter
  ).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Royal Indigo Header */}
      <div className="rounded-3xl royal-gradient p-6 sm:p-8 text-white shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-2 border ${
                isSuperAdmin
                  ? 'bg-purple-500/25 border-purple-300/40 text-purple-100'
                  : 'bg-white/15 border-white/20 text-amber-300'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              {isSuperAdmin
                ? 'Super Admin • Full System Governance'
                : 'Admin • Moderation & Approvals'}
            </span>
            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold">
              Seller Onboarding, Property Approvals &amp; Support Inbox
            </h1>
            <p className="text-sm text-indigo-100 mt-1">
              Review seller registrations, inspect agency sub-agents, verify listings, and manage Contact Us inquiries.
            </p>
          </div>
          <Link
            to="/dashboard"
            className="px-4 py-2.5 rounded-xl bg-white text-[#1E1B4B] font-bold text-xs shadow hover:bg-indigo-50 transition-colors self-start sm:self-auto"
          >
            View Workspace Analytics
          </Link>
        </div>

        {/* Live Stats Bar */}
        {stats && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">
            <div className="bg-white/10 backdrop-blur border border-white/15 rounded-2xl p-4">
              <p className="text-xs font-semibold text-indigo-100">Pending Sellers</p>
              <p className="font-heading text-2xl font-extrabold text-amber-300 mt-1">
                {stats.pendingSellers}
              </p>
            </div>
            <div className="bg-white/10 backdrop-blur border border-white/15 rounded-2xl p-4">
              <p className="text-xs font-semibold text-indigo-100">Pending Properties</p>
              <p className="font-heading text-2xl font-extrabold text-rose-300 mt-1">
                {stats.pendingProperties}
              </p>
            </div>
            <div className="bg-white/10 backdrop-blur border border-white/15 rounded-2xl p-4">
              <p className="text-xs font-semibold text-indigo-100">Live Listings</p>
              <p className="font-heading text-2xl font-extrabold text-emerald-300 mt-1">
                {stats.approvedProperties}
              </p>
            </div>
            <div className="bg-white/10 backdrop-blur border border-white/15 rounded-2xl p-4">
              <p className="text-xs font-semibold text-indigo-100">Contact Messages</p>
              <p className="font-heading text-2xl font-extrabold text-white mt-1">
                {contactMessages.length}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Tabs + Status Pills + Per-Tab Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('sellers')}
              className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 transition-all ${
                activeTab === 'sellers'
                  ? 'bg-[#1E1B4B] text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Users className="w-4 h-4" />
              Seller Accounts ({tabSellerCount})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('properties')}
              className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 transition-all ${
                activeTab === 'properties'
                  ? 'bg-[#1E1B4B] text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Building2 className="w-4 h-4" />
              Property Listings ({tabPropertyCount})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('messages')}
              className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 transition-all ${
                activeTab === 'messages'
                  ? 'bg-[#1E1B4B] text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              Contact Messages ({tabMessageCount})
            </button>
            {isSuperAdmin && (
              <button
                type="button"
                onClick={() => setActiveTab('users')}
                className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 transition-all ${
                  activeTab === 'users'
                    ? 'bg-purple-700 text-white shadow-sm'
                    : 'text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200/80'
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                Admin &amp; User Control ({allUsers.length})
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {filterOptions.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setFilter(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  currentFilter === st
                    ? 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200'
                    : 'text-slate-500 hover:bg-slate-100'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {/* Dedicated Search Bar for Current Tab */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-2 border-t border-slate-100">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={currentSearch}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 bg-slate-50/80 text-sm text-slate-800 focus:outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
            />
            {currentSearch && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          {currentSearch.trim() && currentFilter !== 'All' && (
            <span className="px-3 py-1.5 rounded-xl bg-indigo-50 border border-indigo-200 text-[11px] font-semibold text-indigo-700 shrink-0">
              Searching across all statuses
            </span>
          )}
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-12 flex justify-center">
          <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
        </div>
      ) : activeTab === 'sellers' ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          {displayedSellers.length === 0 ? (
            <div className="p-12 text-center text-slate-500 text-sm">
              {sellerSearch.trim()
                ? `No sellers matched "${sellerSearch.trim()}".`
                : (
                  <>
                    No seller accounts found in the <strong>{sellerFilter}</strong> queue.
                  </>
                )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-3.5 px-4">Seller</th>
                    <th className="py-3.5 px-4">Role, Agency Code &amp; Team</th>
                    <th className="py-3.5 px-4">Contact</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {displayedSellers.map((seller) => {
                    const roleLabel = getUserRoleLabel(seller);
                    const isAgencyRow = seller.role === 'Agency';
                    const subs = seller.subAgents || [];
                    const isExpanded = Boolean(expandedAgencies[seller._id]);
                    const displayCode = seller.agencyCode || seller.agencyId?.agencyCode || '';

                    return (
                      <Fragment key={seller._id}>
                        <tr className="hover:bg-slate-50/70">
                          <td className="py-4 px-4 align-top">
                            <p className="font-bold text-slate-900">{seller.name}</p>
                            <p className="text-xs text-slate-500">
                              Joined {new Date(seller.createdAt).toLocaleDateString()}
                            </p>
                          </td>

                          <td className="py-4 px-4 align-top">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`inline-block px-2.5 py-0.5 rounded-md text-xs font-bold border ${getRoleBadgeClass(
                                  roleLabel
                                )}`}
                              >
                                {roleLabel}
                              </span>
                              {seller.agentId && (
                                <span className="inline-block px-2 py-0.5 rounded-md bg-violet-50 border border-violet-200 text-[11px] font-mono font-bold text-violet-800">
                                  ID: {seller.agentId}
                                </span>
                              )}
                            </div>

                            {seller.companyName && (
                              <p className="text-xs font-medium text-slate-600 mt-1">
                                {seller.companyName}
                              </p>
                            )}

                            {displayCode && (
                              <p className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-indigo-700 bg-indigo-50 border border-indigo-200/80 px-2 py-0.5 rounded-md mt-1">
                                <KeyRound className="w-3 h-3" />
                                Agency Code: {displayCode}
                              </p>
                            )}

                            {seller.role === 'Channel Partner' && (
                              seller.partnerCode ? (
                                <p className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md mt-1">
                                  <KeyRound className="w-3 h-3 text-amber-600" />
                                  Partner Code: {seller.partnerCode}
                                </p>
                              ) : (
                                <p className="inline-block text-[11px] font-medium text-slate-500 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-md mt-1">
                                  Code assigned on approval
                                </p>
                              )
                            )}

                            {/* Sub-Agents Dropdown Toggle for Agencies */}
                            {isAgencyRow && (
                              <div className="mt-2">
                                <button
                                  type="button"
                                  onClick={() => toggleAgencyExpand(seller._id)}
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-violet-50 hover:bg-violet-100 text-violet-800 border border-violet-200 text-xs font-bold transition-colors"
                                >
                                  <Users className="w-3.5 h-3.5" />
                                  Sub-Agents ({subs.length})
                                  {isExpanded ? (
                                    <ChevronUp className="w-3.5 h-3.5" />
                                  ) : (
                                    <ChevronDown className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              </div>
                            )}
                          </td>

                          <td className="py-4 px-4 text-xs text-slate-600 align-top">
                            <p>{seller.email}</p>
                            <p className="mt-0.5 font-medium text-slate-800">{seller.phone}</p>
                          </td>

                          <td className="py-4 px-4 align-top">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border ${getStatusBadgeClass(
                                  seller.approvalStatus
                                )}`}
                              >
                                <Clock className="w-3 h-3" />
                                {seller.approvalStatus}
                              </span>
                              {seller.isBlocked && (
                                <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-200">
                                  Blocked
                                </span>
                              )}
                            </div>
                          </td>

                          <td className="py-4 px-4 text-right align-top">
                            <div className="inline-flex gap-2">
                              {seller.approvalStatus !== 'Approved' && (
                                <button
                                  type="button"
                                  disabled={processingId === seller._id}
                                  onClick={() => handleSellerDecision(seller._id, 'Approved')}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm disabled:opacity-50"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  Approve
                                </button>
                              )}
                              {seller.approvalStatus !== 'Rejected' && (
                                <button
                                  type="button"
                                  disabled={processingId === seller._id}
                                  onClick={() => handleSellerDecision(seller._id, 'Rejected')}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold disabled:opacity-50"
                                >
                                  <XCircle className="w-3.5 h-3.5" />
                                  Reject
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>

                        {/* Expandable Sub-Agents Dropdown Drawer Row */}
                        {isAgencyRow && isExpanded && (
                          <tr className="bg-violet-50/40">
                            <td colSpan={5} className="px-6 py-4 border-t border-violet-100">
                              <div className="bg-white rounded-2xl border border-violet-200/80 p-4 shadow-sm space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <p className="text-xs font-extrabold text-[#1E1B4B] flex items-center gap-2">
                                    <Users className="w-4 h-4 text-violet-600" />
                                    Sub-Agents under {seller.companyName || seller.name} ({subs.length})
                                  </p>
                                  {seller.agencyCode && (
                                    <span className="text-[11px] font-mono font-bold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-lg border border-indigo-200">
                                      Agency Code: {seller.agencyCode}
                                    </span>
                                  )}
                                </div>

                                {subs.length === 0 ? (
                                  <p className="text-xs text-slate-500 py-2">
                                    This agency has not added any sub-agents yet.
                                  </p>
                                ) : (
                                  <div className="overflow-x-auto">
                                    <table className="w-full text-left border-collapse text-xs">
                                      <thead>
                                        <tr className="border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                          <th className="py-2 pr-3">Sub-Agent Name</th>
                                          <th className="py-2 px-3">Category &amp; IDs</th>
                                          <th className="py-2 px-3">Phone &amp; Email</th>
                                          <th className="py-2 px-3">Properties</th>
                                          <th className="py-2 px-3">Status</th>
                                          <th className="py-2 pl-3 text-right">Actions</th>
                                        </tr>
                                      </thead>
                                      <tbody className="divide-y divide-slate-100">
                                        {subs.map((sub) => (
                                          <tr key={sub._id} className="hover:bg-slate-50/70">
                                            <td className="py-2.5 pr-3 font-bold text-slate-900">
                                              {sub.name}
                                            </td>
                                            <td className="py-2.5 px-3">
                                              <div className="flex flex-wrap items-center gap-1.5">
                                                <span
                                                  className={`px-2 py-0.5 rounded text-[10px] font-bold border ${getRoleBadgeClass(
                                                    'Sub-Agent'
                                                  )}`}
                                                >
                                                  Sub-Agent
                                                </span>
                                                {sub.agentId && (
                                                  <span className="px-2 py-0.5 rounded bg-violet-50 border border-violet-200 font-mono text-[10px] font-bold text-violet-900">
                                                    ID: {sub.agentId}
                                                  </span>
                                                )}
                                                <span className="px-2 py-0.5 rounded bg-indigo-50 border border-indigo-200 font-mono text-[10px] font-bold text-indigo-800">
                                                  Code: {sub.agencyCode || seller.agencyCode}
                                                </span>
                                              </div>
                                            </td>
                                            <td className="py-2.5 px-3 text-slate-600">
                                              <p className="font-semibold text-slate-800">
                                                {sub.phone}
                                              </p>
                                              <p>{sub.email}</p>
                                            </td>
                                            <td className="py-2.5 px-3 font-bold text-indigo-700">
                                              {sub.assignedPropertiesCount || 0}
                                            </td>
                                            <td className="py-2.5 px-3">
                                              <div className="flex flex-wrap items-center gap-1">
                                                <span
                                                  className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border ${getStatusBadgeClass(
                                                    sub.approvalStatus
                                                  )}`}
                                                >
                                                  {sub.approvalStatus}
                                                </span>
                                                {sub.isBlocked && (
                                                  <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                                                    Blocked
                                                  </span>
                                                )}
                                              </div>
                                            </td>
                                            <td className="py-2.5 pl-3 text-right">
                                              <div className="inline-flex gap-1.5">
                                                {sub.approvalStatus !== 'Approved' && (
                                                  <button
                                                    type="button"
                                                    disabled={processingId === sub._id}
                                                    onClick={() =>
                                                      handleSellerDecision(sub._id, 'Approved')
                                                    }
                                                    className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold disabled:opacity-50"
                                                  >
                                                    Approve
                                                  </button>
                                                )}
                                                {sub.approvalStatus !== 'Rejected' && (
                                                  <button
                                                    type="button"
                                                    disabled={processingId === sub._id}
                                                    onClick={() =>
                                                      handleSellerDecision(sub._id, 'Rejected')
                                                    }
                                                    className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[10px] font-bold disabled:opacity-50"
                                                  >
                                                    Reject
                                                  </button>
                                                )}
                                              </div>
                                            </td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                )}
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : activeTab === 'properties' ? (
        <div className="space-y-4">
          {displayedProperties.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center text-slate-500 text-sm">
              {propertySearch.trim()
                ? `No property listings matched "${propertySearch.trim()}".`
                : (
                  <>
                    No property listings found in the <strong>{propertyFilter}</strong> queue.
                  </>
                )}
            </div>
          ) : (
            displayedProperties.map((prop) => {
              const propAgencyCode =
                prop.agencyId?.agencyCode || prop.sellerId?.agencyCode || '';
              return (
                <div
                  key={prop._id}
                  className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm hover:shadow-md transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-4">
                    <img
                      src={optimizeImageUrl(prop.images?.[0], 400)}
                      alt={prop.title}
                      className="w-24 h-20 rounded-xl object-cover bg-slate-100 shrink-0"
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-slate-900">{prop.title}</h3>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${getStatusBadgeClass(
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
                        </strong>{' '}
                        ({prop.category} / {prop.propertyType})
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 mt-1">
                        <span>
                          Seller: <strong>{prop.sellerId?.name}</strong> (
                          {getPropertySellerLabel(prop)})
                        </span>
                        {prop.sellerId?.phone && (
                          <span className="text-slate-500">• {prop.sellerId.phone}</span>
                        )}
                        {propAgencyCode && (
                          <span className="px-2 py-0.5 rounded bg-indigo-50 border border-indigo-200 text-[10px] font-mono font-bold text-indigo-700">
                            Code: {propAgencyCode}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 self-end sm:self-center">
                    <Link
                      to={`/properties/${prop._id}`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
                    >
                      Preview <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                    {prop.approvalStatus !== 'Approved' && (
                      <button
                        type="button"
                        disabled={processingId === prop._id}
                        onClick={() => handlePropertyDecision(prop._id, 'Approved')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Approve
                      </button>
                    )}
                    {prop.approvalStatus !== 'Rejected' && (
                      <button
                        type="button"
                        disabled={processingId === prop._id}
                        onClick={() => handlePropertyDecision(prop._id, 'Rejected')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold disabled:opacity-50"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Reject
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : activeTab === 'users' && isSuperAdmin ? (
        <div className="space-y-6">
          {/* Super Admin Exclusive: Create New Admin Account */}
          <div className="bg-white rounded-3xl border border-purple-200/90 p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-800 border border-purple-200 text-[10px] font-bold uppercase tracking-wider mb-1">
                  Super Admin Exclusive
                </span>
                <h2 className="font-heading text-lg font-extrabold text-[#1E1B4B] flex items-center gap-2">
                  <UserPlus className="w-5 h-5 text-purple-600" />
                  Create New Admin Account
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Onboard verified platform moderators with immediate Admin approval status.
                </p>
              </div>
            </div>

            <form
              onSubmit={handleCreateAdmin}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
            >
              <input
                type="text"
                required
                minLength={2}
                placeholder="Admin Full Name *"
                value={adminForm.name}
                onChange={(e) => setAdminForm({ ...adminForm, name: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-sm focus:outline-none focus:bg-white focus:border-purple-500"
              />
              <input
                type="email"
                required
                placeholder="Admin Email *"
                value={adminForm.email}
                onChange={(e) => setAdminForm({ ...adminForm, email: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-sm focus:outline-none focus:bg-white focus:border-purple-500"
              />
              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                required
                placeholder="10-Digit Phone *"
                value={adminForm.phone}
                onChange={(e) =>
                  setAdminForm({
                    ...adminForm,
                    phone: e.target.value.replace(/\D/g, '').slice(0, 10),
                  })
                }
                className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-sm focus:outline-none focus:bg-white focus:border-purple-500"
              />
              <div className="flex gap-2">
                <input
                  type="password"
                  minLength={6}
                  required
                  placeholder="Password (min 6) *"
                  value={adminForm.password}
                  onChange={(e) => setAdminForm({ ...adminForm, password: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-sm focus:outline-none focus:bg-white focus:border-purple-500"
                />
                <button
                  type="submit"
                  disabled={creatingAdmin}
                  className="px-4 py-2.5 rounded-xl bg-purple-700 hover:bg-purple-800 text-white text-xs font-bold shrink-0 shadow-sm disabled:opacity-50 transition-colors"
                >
                  {creatingAdmin ? '...' : '+ Create Admin'}
                </button>
              </div>
            </form>
          </div>

          {/* All Platform Users Directory */}
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-heading text-base font-extrabold text-[#1E1B4B]">
                All Platform Users Directory ({displayedUsers.length})
              </h3>
              <span className="text-xs font-semibold text-slate-500">
                Suspend, reactivate, or remove platform accounts
              </span>
            </div>

            {displayedUsers.length === 0 ? (
              <div className="p-12 text-center text-sm text-slate-500">
                No platform users matched the selected role or search query.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[780px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="py-3.5 px-4">User &amp; Phone</th>
                      <th className="py-3.5 px-4">Email</th>
                      <th className="py-3.5 px-4">Role</th>
                      <th className="py-3.5 px-4">Codes</th>
                      <th className="py-3.5 px-4">Account Status</th>
                      <th className="py-3.5 px-4 text-right">Super Admin Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {displayedUsers.map((u) => {
                      const isSelf = u._id === user?._id;
                      const roleLabel = getUserRoleLabel(u);
                      const codeDisplay =
                        u.partnerCode ||
                        u.agencyCode ||
                        u.agencyId?.agencyCode ||
                        '';

                      return (
                        <tr
                          key={u._id}
                          className={u.isSuspended ? 'bg-rose-50/40' : 'hover:bg-slate-50/70'}
                        >
                          <td className="py-3.5 px-4">
                            <p className="font-bold text-slate-900">
                              {u.name}{' '}
                              {isSelf && (
                                <span className="text-[10px] font-bold text-purple-700 bg-purple-100 px-1.5 py-0.5 rounded ml-1">
                                  You
                                </span>
                              )}
                            </p>
                            <p className="text-xs text-slate-500">{u.phone}</p>
                          </td>

                          <td className="py-3.5 px-4 text-xs text-slate-700">{u.email}</td>

                          <td className="py-3.5 px-4">
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-md text-xs font-bold border ${getRoleBadgeClass(
                                roleLabel
                              )}`}
                            >
                              {roleLabel}
                            </span>
                          </td>

                          <td className="py-3.5 px-4 text-xs">
                            <div className="flex flex-col gap-1">
                              {u.partnerCode && (
                                <span className="inline-block w-fit px-2 py-0.5 rounded bg-amber-50 border border-amber-200 font-mono text-[10px] font-bold text-amber-800">
                                  Partner: {u.partnerCode}
                                </span>
                              )}
                              {!u.partnerCode && codeDisplay && (
                                <span className="inline-block w-fit px-2 py-0.5 rounded bg-indigo-50 border border-indigo-200 font-mono text-[10px] font-bold text-indigo-800">
                                  Agency: {codeDisplay}
                                </span>
                              )}
                              {u.agentId && (
                                <span className="inline-block w-fit px-2 py-0.5 rounded bg-violet-50 border border-violet-200 font-mono text-[10px] font-bold text-violet-800">
                                  ID: {u.agentId}
                                </span>
                              )}
                              {!u.partnerCode && !codeDisplay && !u.agentId && (
                                <span className="text-slate-400">—</span>
                              )}
                            </div>
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {u.isSuspended ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-200">
                                  <Ban className="w-3 h-3" />
                                  Suspended
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                                  <CheckCircle2 className="w-3 h-3" />
                                  Active
                                </span>
                              )}
                              {u.isBlocked && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                                  Agency Blocked
                                </span>
                              )}
                            </div>
                          </td>

                          <td className="py-3.5 px-4 text-right">
                            {isSelf ? (
                              <span className="text-[11px] font-semibold text-slate-400">
                                Protected Session
                              </span>
                            ) : (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={processingId === u._id}
                                  onClick={() => handleToggleSuspendUser(u)}
                                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-colors disabled:opacity-50 ${
                                    u.isSuspended
                                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600'
                                      : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200'
                                  }`}
                                >
                                  {u.isSuspended ? (
                                    <>
                                      <Unlock className="w-3 h-3" />
                                      Activate
                                    </>
                                  ) : (
                                    <>
                                      <Ban className="w-3 h-3" />
                                      Suspend
                                    </>
                                  )}
                                </button>

                                {u.role !== 'Super Admin' && (
                                  <button
                                    type="button"
                                    disabled={processingId === u._id}
                                    onClick={() => handleDeleteUser(u)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 transition-colors disabled:opacity-50"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                    Delete
                                  </button>
                                )}
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {displayedMessages.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center text-slate-500 text-sm">
              {messageSearch.trim()
                ? `No Contact Us messages matched "${messageSearch.trim()}".`
                : (
                  <>
                    No Contact Us submissions found in the <strong>{messageFilter}</strong> view.
                  </>
                )}
            </div>
          ) : (
            displayedMessages.map((msg) => (
              <div
                key={msg._id}
                className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm flex flex-col md:flex-row md:items-start justify-between gap-4"
              >
                <div className="space-y-2 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900">{msg.subject}</h3>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${getStatusBadgeClass(
                        msg.status
                      )}`}
                    >
                      {msg.status}
                    </span>
                    <span className="text-xs text-slate-400">
                      {new Date(msg.createdAt).toLocaleString()}
                    </span>
                  </div>

                  <p className="text-sm text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-100">
                    {msg.message}
                  </p>

                  <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-600">
                    <span className="text-slate-900 font-bold">{msg.name}</span>
                    <span className="inline-flex items-center gap-1">
                      <Mail className="w-3.5 h-3.5 text-indigo-500" />
                      {msg.email}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5 text-emerald-600" />
                      {msg.phone}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {msg.status !== 'In Progress' && (
                    <button
                      type="button"
                      disabled={processingId === msg._id}
                      onClick={() => handleMessageStatus(msg._id, 'In Progress')}
                      className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-semibold disabled:opacity-50"
                    >
                      Mark In Progress
                    </button>
                  )}
                  {msg.status !== 'Resolved' && (
                    <button
                      type="button"
                      disabled={processingId === msg._id}
                      onClick={() => handleMessageStatus(msg._id, 'Resolved')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Mark Resolved
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
