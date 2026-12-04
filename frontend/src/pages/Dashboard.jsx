import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Building2,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  ImagePlus,
  LayoutDashboard,
  Plus,
  ShieldCheck,
  Star,
  Trash2,
  TrendingUp,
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
} from '../utils/formatters';

export default function Dashboard() {
  const { user, refreshUser } = useAuth();
  const isSeller = user && SELLER_ROLES.includes(user.role);
  const isAgency = user?.role === 'Agency';
  const isAdmin = user && ['Admin', 'Super Admin'].includes(user.role);
  const isBuyer = user?.role === 'Buyer';
  const isSubAgent = user?.role === 'Individual Agent' && Boolean(user?.agencyId);

  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState({});
  const [properties, setProperties] = useState([]);
  const [leads, setLeads] = useState([]);
  const [visits, setVisits] = useState([]);
  const [subAgents, setSubAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [visitConflictAlert, setVisitConflictAlert] = useState('');

  // Add Property Modal / Drawer state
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

  // Add Sub-Agent state
  const [agentForm, setAgentForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
  });
  const [creatingAgent, setCreatingAgent] = useState(false);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      await refreshUser();
      const requests = [
        api.get('/dashboard/stats'),
        api.get('/leads'),
        api.get('/visits'),
      ];
      if (isSeller) requests.push(api.get('/properties/my/listings'));
      if (isAgency && user?.approvalStatus === 'Approved') {
        requests.push(api.get('/agency/agents'));
      }

      const results = await Promise.all(requests);
      setStats(results[0].data.stats || {});
      setLeads(results[1].data.leads || []);
      setVisits(results[2].data.visits || []);

      let idx = 3;
      if (isSeller && results[idx]) {
        setProperties(results[idx].data.properties || []);
        idx++;
      }
      if (isAgency && user?.approvalStatus === 'Approved' && results[idx]) {
        setSubAgents(results[idx].data.agents || []);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) loadDashboardData();
  }, [user?._id, user?.approvalStatus]);

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files || []).slice(0, 6);
    setSelectedFiles(files);
    setPreviewUrls(files.map((f) => URL.createObjectURL(f)));
  };

  const handleCreateProperty = async (e) => {
    e.preventDefault();
    if (selectedFiles.length === 0) {
      toast.error('Please upload at least one property photo (stored via Cloudinary)');
      return;
    }

    setCreatingProperty(true);
    try {
      const formData = new FormData();
      Object.entries(propForm).forEach(([k, v]) => {
        if (v !== '') formData.append(k, v);
      });
      selectedFiles.forEach((file) => {
        formData.append('images', file);
      });

      const { data } = await api.post('/properties', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      toast.success(data.message);
      setShowAddProperty(false);
      setSelectedFiles([]);
      setPreviewUrls([]);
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
      loadDashboardData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to publish property');
    } finally {
      setCreatingProperty(false);
    }
  };

  const handleDeleteProperty = async (propertyId) => {
    if (!window.confirm('Delete this property listing?')) return;
    try {
      const { data } = await api.delete(`/properties/${propertyId}`);
      toast.success(data.message);
      loadDashboardData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to delete property');
    }
  };

  const handleLeadStageChange = async (leadId, status) => {
    try {
      const { data } = await api.patch(`/leads/${leadId}/status`, { status });
      toast.success(data.message);
      setLeads((prev) => prev.map((l) => (l._id === leadId ? data.lead : l)));
      const statsRes = await api.get('/dashboard/stats');
      setStats(statsRes.data.stats || {});
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update lead stage');
    }
  };

  const handleVisitStatusChange = async (visitId, status) => {
    setVisitConflictAlert('');
    try {
      const { data } = await api.patch(`/visits/${visitId}/status`, { status });
      toast.success(data.message);
      setVisits((prev) => prev.map((v) => (v._id === visitId ? data.visit : v)));
      const statsRes = await api.get('/dashboard/stats');
      setStats(statsRes.data.stats || {});
    } catch (error) {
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
      setAgentForm({ name: '', email: '', phone: '', password: '' });
      loadDashboardData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to add sub-agent');
    } finally {
      setCreatingAgent(false);
    }
  };

  const handleAssignProperty = async (propertyId, agentId) => {
    try {
      const { data } = await api.patch('/agency/assign-property', { propertyId, agentId });
      toast.success(data.message);
      loadDashboardData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to assign property');
    }
  };

  const handleAssignLead = async (leadId, agentId) => {
    try {
      const { data } = await api.patch('/agency/assign-lead', { leadId, agentId });
      toast.success(data.message);
      loadDashboardData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to assign lead');
    }
  };

  const navItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    ...(isSeller ? [{ id: 'properties', label: 'My Properties', icon: Building2 }] : []),
    {
      id: 'leads',
      label: isBuyer ? 'My Inquiries' : 'Lead Pipeline',
      icon: ClipboardList,
    },
    { id: 'visits', label: 'Site Visits', icon: CalendarCheck },
    ...(isAgency ? [{ id: 'team', label: 'My Agents', icon: Users }] : []),
  ];

  const kpiCards = () => {
    if (isAdmin) {
      return [
        { label: 'Pending Sellers', value: stats.pendingSellers ?? 0, color: 'from-amber-500 to-orange-500' },
        { label: 'Pending Properties', value: stats.pendingProperties ?? 0, color: 'from-rose-500 to-pink-500' },
        { label: 'Active Leads', value: stats.activeLeads ?? 0, color: 'from-indigo-500 to-sky-500' },
        { label: 'Scheduled Visits', value: stats.scheduledVisits ?? 0, color: 'from-emerald-500 to-teal-500' },
      ];
    }
    if (isBuyer) {
      return [
        { label: 'Sent Inquiries', value: stats.totalInquiries ?? 0, color: 'from-indigo-500 to-sky-500' },
        { label: 'Scheduled Visits', value: stats.scheduledVisits ?? 0, color: 'from-amber-500 to-orange-500' },
        { label: 'Completed Visits', value: stats.completedVisits ?? 0, color: 'from-emerald-500 to-teal-500' },
        { label: 'Reviews Written', value: stats.reviewsSubmitted ?? 0, color: 'from-purple-500 to-fuchsia-500' },
      ];
    }
    return [
      {
        label: isSubAgent ? 'Assigned Listings' : 'Total Listings',
        value: (isSubAgent ? stats.assignedListings : stats.totalListings) ?? 0,
        color: 'from-indigo-500 to-sky-500',
      },
      {
        label: isAgency ? 'Sub-Agents' : 'Approved Listings',
        value: (isAgency ? stats.subAgentsCount : stats.approvedProperties) ?? 0,
        color: 'from-emerald-500 to-teal-500',
      },
      { label: 'Active Leads', value: stats.activeLeads ?? 0, color: 'from-amber-500 to-orange-500' },
      { label: 'Scheduled Visits', value: stats.scheduledVisits ?? 0, color: 'from-purple-500 to-pink-500' },
    ];
  };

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
            <h3 className="text-sm font-extrabold">
              Account Status: {user.approvalStatus}
            </h3>
            <p className="text-xs mt-0.5">
              {user.approvalStatus === 'Rejected'
                ? `Your seller application was rejected${user.rejectionReason ? `: ${user.rejectionReason}` : '.'}`
                : 'Your seller account is awaiting Admin/Super Admin approval. Once approved, you can publish new properties and manage leads.'}
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Sidebar Navigation */}
        <aside className="lg:col-span-3 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
              <div className="w-11 h-11 rounded-2xl hero-gradient text-white font-extrabold flex items-center justify-center shadow">
                {user?.name?.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-slate-900 truncate">{user?.name}</p>
                <span
                  className={`inline-block mt-0.5 px-2 py-0.5 rounded text-[10px] font-bold border ${getRoleBadgeClass(
                    user?.role
                  )}`}
                >
                  {isSubAgent ? 'Agency Sub-Agent' : user?.role}
                </span>
              </div>
            </div>

            <nav className="mt-4 space-y-1.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-bold transition-all ${
                      active
                        ? 'bg-gradient-to-r from-indigo-600 to-sky-600 text-white shadow-md shadow-indigo-500/20'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </button>
                );
              })}

              {isAdmin && (
                <Link
                  to="/admin"
                  className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 transition-colors"
                >
                  <ShieldCheck className="w-4 h-4" />
                  Open Admin Approvals
                </Link>
              )}
            </nav>
          </div>
        </aside>

        {/* Main Content Area */}
        <section className="lg:col-span-9 space-y-6">
          {/* Top KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {kpiCards().map((card) => (
              <div
                key={card.label}
                className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm relative overflow-hidden"
              >
                <div className={`h-1.5 w-full absolute top-0 left-0 bg-gradient-to-r ${card.color}`} />
                <p className="text-xs font-bold text-slate-500 mt-1">{card.label}</p>
                <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
                  {loading ? '—' : card.value}
                </p>
              </div>
            ))}
          </div>

          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-indigo-600" />
                    Workspace Summary
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Real-time metrics computed directly from MongoDB for your role.
                  </p>
                </div>

                {isSeller && user.approvalStatus === 'Approved' && !isSubAgent && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('properties');
                      setShowAddProperty(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-emerald-600 text-white text-xs font-bold shadow"
                  >
                    <Plus className="w-4 h-4" />
                    Add Property Listing
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-indigo-50/60 border border-indigo-100">
                  <h3 className="text-sm font-bold text-indigo-950">Recent Leads ({leads.length})</h3>
                  {leads.slice(0, 3).map((l) => (
                    <div key={l._id} className="mt-3 p-3 rounded-xl bg-white border border-indigo-100 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">
                          {l.propertyId?.title}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {isBuyer ? `Budget: ${formatPrice(l.budget)}` : `From: ${l.buyerId?.name}`}
                        </p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${getStatusBadgeClass(
                          l.status
                        )}`}
                      >
                        {l.status}
                      </span>
                    </div>
                  ))}
                  {leads.length === 0 && (
                    <p className="text-xs text-slate-500 mt-3">No leads recorded yet.</p>
                  )}
                </div>

                <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-100">
                  <h3 className="text-sm font-bold text-emerald-950">
                    Upcoming & Recent Visits ({visits.length})
                  </h3>
                  {visits.slice(0, 3).map((v) => (
                    <div key={v._id} className="mt-3 p-3 rounded-xl bg-white border border-emerald-100 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">
                          {v.propertyId?.title}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {v.visitDate} • {v.timeSlot}
                        </p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${getStatusBadgeClass(
                          v.status
                        )}`}
                      >
                        {v.status}
                      </span>
                    </div>
                  ))}
                  {visits.length === 0 && (
                    <p className="text-xs text-slate-500 mt-3">No site visits scheduled yet.</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* PROPERTIES TAB (Sellers) */}
          {activeTab === 'properties' && isSeller && (
            <div className="space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">
                    {isSubAgent ? 'Assigned Properties' : 'My Property Listings'}
                  </h2>
                  <p className="text-xs text-slate-500">
                    Images are uploaded directly to Cloudinary; new listings require Admin approval.
                  </p>
                </div>

                {!isSubAgent && (
                  <button
                    type="button"
                    disabled={user.approvalStatus !== 'Approved'}
                    onClick={() => setShowAddProperty(!showAddProperty)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-600 text-white text-xs font-bold shadow disabled:opacity-50"
                  >
                    {showAddProperty ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                    {showAddProperty ? 'Close Form' : 'Add New Property'}
                  </button>
                )}
              </div>

              {/* Add Property Form */}
              {showAddProperty && (
                <form
                  onSubmit={handleCreateProperty}
                  className="bg-white rounded-2xl border-2 border-indigo-200 p-6 shadow-md space-y-4"
                >
                  <h3 className="text-base font-extrabold text-indigo-950">
                    Publish New Property Listing
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Property Title *
                      </label>
                      <input
                        type="text"
                        required
                        value={propForm.title}
                        onChange={(e) => setPropForm({ ...propForm, title: e.target.value })}
                        placeholder="e.g. Lakeview 3BHK Designer Flat"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Price (₹) *
                      </label>
                      <input
                        type="number"
                        min="1"
                        required
                        value={propForm.price}
                        onChange={(e) => setPropForm({ ...propForm, price: e.target.value })}
                        placeholder="e.g. 9500000"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Listing Type *
                      </label>
                      <select
                        value={propForm.listingType}
                        onChange={(e) => setPropForm({ ...propForm, listingType: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-indigo-500"
                      >
                        <option value="Sale">Sale</option>
                        <option value="Rent">Rent</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Category *
                      </label>
                      <select
                        value={propForm.category}
                        onChange={(e) => setPropForm({ ...propForm, category: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-indigo-500"
                      >
                        <option value="Residential">Residential</option>
                        <option value="Commercial">Commercial</option>
                        <option value="Plot">Plot</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Property Type *
                      </label>
                      <select
                        value={propForm.propertyType}
                        onChange={(e) => setPropForm({ ...propForm, propertyType: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-indigo-500"
                      >
                        <option value="Flat">Flat</option>
                        <option value="Villa">Villa</option>
                        <option value="Office">Office</option>
                        <option value="Shop">Shop</option>
                        <option value="Land">Land</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">City *</label>
                      <input
                        type="text"
                        required
                        value={propForm.city}
                        onChange={(e) => setPropForm({ ...propForm, city: e.target.value })}
                        placeholder="e.g. Kolkata"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Area / Locality *
                      </label>
                      <input
                        type="text"
                        required
                        value={propForm.area}
                        onChange={(e) => setPropForm({ ...propForm, area: e.target.value })}
                        placeholder="e.g. New Town"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-indigo-500"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Street Address
                      </label>
                      <input
                        type="text"
                        value={propForm.address}
                        onChange={(e) => setPropForm({ ...propForm, address: e.target.value })}
                        placeholder="Building / Street details"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-indigo-500"
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-2 sm:col-span-2">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Beds</label>
                        <input
                          type="number"
                          min="0"
                          value={propForm.bedrooms}
                          onChange={(e) => setPropForm({ ...propForm, bedrooms: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Baths</label>
                        <input
                          type="number"
                          min="0"
                          value={propForm.bathrooms}
                          onChange={(e) => setPropForm({ ...propForm, bathrooms: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Sq.Ft</label>
                        <input
                          type="number"
                          min="0"
                          value={propForm.areaSqFt}
                          onChange={(e) => setPropForm({ ...propForm, areaSqFt: e.target.value })}
                          placeholder="1450"
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm"
                        />
                      </div>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Amenities (comma separated)
                      </label>
                      <input
                        type="text"
                        value={propForm.amenities}
                        onChange={(e) => setPropForm({ ...propForm, amenities: e.target.value })}
                        placeholder="Parking, Lift, Swimming Pool, 24x7 Security"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm"
                      />
                    </div>

                    {isAgency && subAgents.length > 0 && (
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Assign to Sub-Agent (Optional)
                        </label>
                        <select
                          value={propForm.assignedAgentId}
                          onChange={(e) =>
                            setPropForm({ ...propForm, assignedAgentId: e.target.value })
                          }
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm"
                        >
                          <option value="">Unassigned (Agency Direct)</option>
                          {subAgents.map((a) => (
                            <option key={a._id} value={a._id}>
                              {a.name} ({a.email})
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Description *
                      </label>
                      <textarea
                        rows="3"
                        required
                        value={propForm.description}
                        onChange={(e) => setPropForm({ ...propForm, description: e.target.value })}
                        placeholder="Describe property highlights, surroundings, and connectivity..."
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm"
                      />
                    </div>

                    {/* Cloudinary Image Upload */}
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Property Photos * (Uploaded securely to Cloudinary)
                      </label>
                      <label className="flex flex-col items-center justify-center p-5 rounded-2xl border-2 border-dashed border-indigo-300 bg-indigo-50/40 hover:bg-indigo-50 cursor-pointer transition-colors">
                        <ImagePlus className="w-7 h-7 text-indigo-600 mb-1" />
                        <span className="text-xs font-bold text-indigo-700">
                          Click to select up to 6 images (JPG, PNG, WEBP)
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
                        <div className="mt-3 flex flex-wrap gap-2">
                          {previewUrls.map((url, idx) => (
                            <img
                              key={idx}
                              src={url}
                              alt=""
                              className="w-20 h-16 rounded-xl object-cover border border-slate-200"
                            />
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
                      className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-emerald-600 text-white text-xs font-bold shadow disabled:opacity-60"
                    >
                      {creatingProperty ? 'Uploading to Cloudinary...' : 'Submit Property'}
                    </button>
                  </div>
                </form>
              )}

              {/* Property List */}
              {properties.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
                  No properties listed yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {properties.map((prop) => (
                    <div
                      key={prop._id}
                      className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="flex items-start gap-4">
                        <img
                          src={prop.images?.[0]}
                          alt={prop.title}
                          className="w-24 h-20 rounded-xl object-cover bg-slate-100 shrink-0"
                        />
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-extrabold text-slate-900">{prop.title}</h3>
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
                            <strong className="text-indigo-600">
                              {formatPrice(prop.price, prop.listingType)}
                            </strong>
                          </p>
                          {prop.assignedAgentId && (
                            <p className="text-xs text-sky-700 font-semibold mt-1">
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

          {/* LEADS TAB */}
          {activeTab === 'leads' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  {isBuyer ? 'My Property Inquiries' : 'Lead Conversion Pipeline'}
                </h2>
                <p className="text-xs text-slate-500">
                  {isBuyer
                    ? 'Track your inquiries and seller response stages.'
                    : 'Move buyer leads through New → Contacted → Visit Scheduled → Negotiation → Closed.'}
                </p>
              </div>

              {leads.length === 0 ? (
                <p className="text-sm text-slate-500 py-8 text-center">No leads found.</p>
              ) : (
                <div className="space-y-3">
                  {leads.map((lead) => (
                    <div
                      key={lead._id}
                      className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            to={`/properties/${lead.propertyId?._id}`}
                            className="text-sm font-extrabold text-indigo-700 hover:underline"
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
                        </div>
                        <p className="text-xs text-slate-700">"{lead.message}"</p>
                        <div className="flex flex-wrap gap-3 text-[11px] font-semibold text-slate-500 pt-1">
                          <span>Budget: {formatPrice(lead.budget)}</span>
                          {!isBuyer && (
                            <span>
                              Buyer: {lead.buyerId?.name} ({lead.buyerId?.phone})
                            </span>
                          )}
                          {lead.assignedAgentId && (
                            <span className="text-sky-700">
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
                  ))}
                </div>
              )}
            </div>
          )}

          {/* SITE VISITS TAB */}
          {activeTab === 'visits' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  Site Visit Schedule & Conflict Guard
                </h2>
                <p className="text-xs text-slate-500">
                  Confirming a visit automatically checks for overlapping property or agent slots.
                </p>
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

              {visits.length === 0 ? (
                <p className="text-sm text-slate-500 py-8 text-center">No site visits scheduled.</p>
              ) : (
                <div className="space-y-3">
                  {visits.map((visit) => (
                    <div
                      key={visit._id}
                      className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            to={`/properties/${visit.propertyId?._id}`}
                            className="text-sm font-extrabold text-slate-900 hover:text-indigo-600"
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
                        </div>
                        <p className="text-xs font-bold text-indigo-600">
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
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Confirm Slot
                              </button>
                            )}
                            {visit.status === 'Confirmed' && (
                              <button
                                type="button"
                                onClick={() => handleVisitStatusChange(visit._id, 'Completed')}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Mark Completed
                              </button>
                            )}
                            {['Requested', 'Confirmed'].includes(visit.status) && (
                              <button
                                type="button"
                                onClick={() => handleVisitStatusChange(visit._id, 'Cancelled')}
                                className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold"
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
                                className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold"
                              >
                                Cancel Visit
                              </button>
                            )}
                            {visit.status === 'Completed' && (
                              <Link
                                to={`/properties/${visit.propertyId?._id}`}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold"
                              >
                                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                                Rate / Review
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

          {/* AGENCY TEAM TAB */}
          {activeTab === 'team' && isAgency && (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2 mb-1">
                  <UserPlus className="w-5 h-5 text-indigo-600" />
                  Add Agency Sub-Agent
                </h2>
                <p className="text-xs text-slate-500 mb-4">
                  Create sub-agents under your agency to assign properties and leads directly to them.
                </p>

                <form
                  onSubmit={handleCreateSubAgent}
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
                >
                  <input
                    type="text"
                    required
                    placeholder="Agent Name"
                    value={agentForm.name}
                    onChange={(e) => setAgentForm({ ...agentForm, name: e.target.value })}
                    className="px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm"
                  />
                  <input
                    type="email"
                    required
                    placeholder="Email Address"
                    value={agentForm.email}
                    onChange={(e) => setAgentForm({ ...agentForm, email: e.target.value })}
                    className="px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm"
                  />
                  <input
                    type="tel"
                    required
                    placeholder="Phone"
                    value={agentForm.phone}
                    onChange={(e) => setAgentForm({ ...agentForm, phone: e.target.value })}
                    className="px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm"
                  />
                  <div className="flex gap-2">
                    <input
                      type="password"
                      minLength={6}
                      required
                      placeholder="Password"
                      value={agentForm.password}
                      onChange={(e) => setAgentForm({ ...agentForm, password: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm"
                    />
                    <button
                      type="submit"
                      disabled={creatingAgent || user.approvalStatus !== 'Approved'}
                      className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shrink-0 disabled:opacity-50"
                    >
                      {creatingAgent ? '...' : 'Add'}
                    </button>
                  </div>
                </form>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                <h3 className="text-base font-extrabold text-slate-900 mb-4">
                  Active Agency Sub-Agents ({subAgents.length})
                </h3>
                {subAgents.length === 0 ? (
                  <p className="text-sm text-slate-500">No sub-agents added yet.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {subAgents.map((agent) => (
                      <div
                        key={agent._id}
                        className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-3"
                      >
                        <div>
                          <p className="text-sm font-bold text-slate-900">{agent.name}</p>
                          <p className="text-xs text-slate-500">{agent.email}</p>
                          <p className="text-xs text-slate-500">{agent.phone}</p>
                        </div>
                        <div className="text-right text-xs font-bold">
                          <span className="block px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 mb-1">
                            {agent.assignedPropertiesCount} Properties
                          </span>
                          <span className="block px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700">
                            {agent.assignedLeadsCount} Leads
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
