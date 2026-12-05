import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  Mail,
  MessageSquare,
  Phone,
  ShieldCheck,
  Users,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { formatPrice, getRoleBadgeClass, getStatusBadgeClass, getUserRoleLabel } from '../utils/formatters';

export default function AdminPanel() {
  const [searchParams] = useSearchParams();
  const paramTab = searchParams.get('tab');
  const initialTab =
    paramTab === 'properties' ? 'properties' : paramTab === 'messages' ? 'messages' : 'sellers';

  const [activeTab, setActiveTab] = useState(initialTab);
  const [sellerFilter, setSellerFilter] = useState('Pending');
  const [propertyFilter, setPropertyFilter] = useState('Pending');
  const [messageFilter, setMessageFilter] = useState('All');

  const [sellers, setSellers] = useState([]);
  const [properties, setProperties] = useState([]);
  const [contactMessages, setContactMessages] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      const [statsRes, sellersRes, propsRes, msgRes] = await Promise.all([
        api.get('/dashboard/stats'),
        api.get('/admin/sellers', {
          params: sellerFilter !== 'All' ? { status: sellerFilter } : {},
        }),
        api.get('/admin/properties', {
          params: propertyFilter !== 'All' ? { status: propertyFilter } : {},
        }),
        api.get('/contact', {
          params: messageFilter !== 'All' ? { status: messageFilter } : {},
        }),
      ]);
      setStats(statsRes.data.stats);
      setSellers(sellersRes.data.sellers || []);
      setProperties(propsRes.data.properties || []);
      setContactMessages(msgRes.data.messages || []);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to load admin queue');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, [sellerFilter, propertyFilter, messageFilter]);

  const handleSellerDecision = async (sellerId, decision) => {
    let rejectionReason = '';
    if (decision === 'Rejected') {
      rejectionReason = window.prompt('Optional rejection reason:') || '';
    }
    setProcessingId(sellerId);
    try {
      const { data } = await api.patch(`/admin/sellers/${sellerId}/approval`, {
        approvalStatus: decision,
        rejectionReason,
      });
      toast.success(data.message);
      fetchAdminData();
    } catch (error) {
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
    setProcessingId(propertyId);
    try {
      const { data } = await api.patch(`/admin/properties/${propertyId}/approval`, {
        approvalStatus: decision,
        rejectionReason,
      });
      toast.success(data.message);
      fetchAdminData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Action failed');
    } finally {
      setProcessingId(null);
    }
  };

  const handleMessageStatus = async (msgId, status) => {
    setProcessingId(msgId);
    try {
      const { data } = await api.patch(`/contact/${msgId}`, { status });
      toast.success(data.message);
      fetchAdminData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update message status');
    } finally {
      setProcessingId(null);
    }
  };

  const filterOptions =
    activeTab === 'messages'
      ? ['All', 'New', 'In Progress', 'Resolved']
      : ['Pending', 'Approved', 'Rejected', 'All'];

  const currentFilter =
    activeTab === 'sellers'
      ? sellerFilter
      : activeTab === 'properties'
      ? propertyFilter
      : messageFilter;

  const setFilter =
    activeTab === 'sellers'
      ? setSellerFilter
      : activeTab === 'properties'
      ? setPropertyFilter
      : setMessageFilter;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Royal Indigo Header */}
      <div className="rounded-3xl royal-gradient p-6 sm:p-8 text-white shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-bold uppercase tracking-wider mb-2 text-amber-300">
              <ShieldCheck className="w-4 h-4" />
              Admin Governance Center
            </span>
            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold">
              Seller Onboarding, Property Approvals &amp; Support Inbox
            </h1>
            <p className="text-sm text-indigo-100 mt-1">
              Review pending seller registrations, verify listings, and respond to Contact Us
              inquiries.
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

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-3 rounded-2xl border border-slate-200/80 shadow-sm">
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
            Seller Accounts ({sellers.length})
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
            Property Listings ({properties.length})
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
            Contact Messages ({contactMessages.length})
          </button>
        </div>

        <div className="flex items-center gap-1.5">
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

      {/* Content */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-12 flex justify-center">
          <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
        </div>
      ) : activeTab === 'sellers' ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          {sellers.length === 0 ? (
            <div className="p-12 text-center text-slate-500 text-sm">
              No seller accounts found in the <strong>{sellerFilter}</strong> queue.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-3.5 px-4">Seller</th>
                    <th className="py-3.5 px-4">Role &amp; Company</th>
                    <th className="py-3.5 px-4">Contact</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {sellers.map((seller) => (
                    <tr key={seller._id} className="hover:bg-slate-50/70">
                      <td className="py-4 px-4">
                        <p className="font-bold text-slate-900">{seller.name}</p>
                        <p className="text-xs text-slate-500">
                          Joined {new Date(seller.createdAt).toLocaleDateString()}
                        </p>
                      </td>
                      <td className="py-4 px-4">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-md text-xs font-bold border ${getRoleBadgeClass(
                            getUserRoleLabel(seller)
                          )}`}
                        >
                          {getUserRoleLabel(seller)}
                        </span>
                        {seller.companyName && (
                          <p className="text-xs font-medium text-slate-600 mt-1">
                            {seller.companyName}
                          </p>
                        )}
                        {seller.agencyCode && (
                          <p className="text-[11px] font-mono font-semibold text-indigo-600 mt-0.5">
                            Code: {seller.agencyCode}
                          </p>
                        )}
                      </td>
                      <td className="py-4 px-4 text-xs text-slate-600">
                        <p>{seller.email}</p>
                        <p className="mt-0.5">{seller.phone}</p>
                      </td>
                      <td className="py-4 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border ${getStatusBadgeClass(
                            seller.approvalStatus
                          )}`}
                        >
                          <Clock className="w-3 h-3" />
                          {seller.approvalStatus}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-right">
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
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : activeTab === 'properties' ? (
        <div className="space-y-4">
          {properties.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center text-slate-500 text-sm">
              No property listings found in the <strong>{propertyFilter}</strong> queue.
            </div>
          ) : (
            properties.map((prop) => (
              <div
                key={prop._id}
                className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm hover:shadow-md transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-4">
                  <img
                    src={prop.images?.[0]}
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
                    <p className="text-xs text-slate-600 mt-1">
                      Seller: <strong>{prop.sellerId?.name}</strong> ({prop.sellerType})
                    </p>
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
            ))
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {contactMessages.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center text-slate-500 text-sm">
              No Contact Us submissions found in the <strong>{messageFilter}</strong> view.
            </div>
          ) : (
            contactMessages.map((msg) => (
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
