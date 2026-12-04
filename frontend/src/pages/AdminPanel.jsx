import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  XCircle,
  ShieldCheck,
  Users,
  Building2,
  ExternalLink,
  Clock,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { formatPrice, getRoleBadgeClass, getStatusBadgeClass } from '../utils/formatters';

export default function AdminPanel() {
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') === 'properties' ? 'properties' : 'sellers';
  const [activeTab, setActiveTab] = useState(initialTab);
  const [sellerFilter, setSellerFilter] = useState('Pending');
  const [propertyFilter, setPropertyFilter] = useState('Pending');
  const [sellers, setSellers] = useState([]);
  const [properties, setProperties] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      const [statsRes, sellersRes, propsRes] = await Promise.all([
        api.get('/dashboard/stats'),
        api.get('/admin/sellers', {
          params: sellerFilter !== 'All' ? { status: sellerFilter } : {},
        }),
        api.get('/admin/properties', {
          params: propertyFilter !== 'All' ? { status: propertyFilter } : {},
        }),
      ]);
      setStats(statsRes.data.stats);
      setSellers(sellersRes.data.sellers || []);
      setProperties(propsRes.data.properties || []);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to load admin queue');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, [sellerFilter, propertyFilter]);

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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="rounded-3xl hero-gradient p-6 sm:p-8 text-white shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 text-xs font-bold uppercase tracking-wider mb-2">
              <ShieldCheck className="w-4 h-4 text-amber-300" />
              Admin Governance Center
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold">
              Seller Onboarding & Property Approvals
            </h1>
            <p className="text-sm text-indigo-100 mt-1">
              Review pending seller registrations and verify property listings before they go live.
            </p>
          </div>
          <Link
            to="/dashboard"
            className="px-4 py-2.5 rounded-xl bg-white text-indigo-700 font-bold text-xs shadow hover:bg-indigo-50 transition-colors self-start sm:self-auto"
          >
            View Platform Analytics
          </Link>
        </div>

        {/* Live Stats Bar */}
        {stats && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">
            <div className="bg-white/15 backdrop-blur rounded-2xl p-4">
              <p className="text-xs font-semibold text-indigo-100">Pending Sellers</p>
              <p className="text-2xl font-extrabold mt-1">{stats.pendingSellers}</p>
            </div>
            <div className="bg-white/15 backdrop-blur rounded-2xl p-4">
              <p className="text-xs font-semibold text-indigo-100">Pending Properties</p>
              <p className="text-2xl font-extrabold mt-1">{stats.pendingProperties}</p>
            </div>
            <div className="bg-white/15 backdrop-blur rounded-2xl p-4">
              <p className="text-xs font-semibold text-indigo-100">Approved Sellers</p>
              <p className="text-2xl font-extrabold mt-1">{stats.approvedSellers}</p>
            </div>
            <div className="bg-white/15 backdrop-blur rounded-2xl p-4">
              <p className="text-xs font-semibold text-indigo-100">Live Listings</p>
              <p className="text-2xl font-extrabold mt-1">{stats.approvedProperties}</p>
            </div>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-3 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('sellers')}
            className={`px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition-all ${
              activeTab === 'sellers'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Users className="w-4 h-4" />
            Seller Accounts ({sellers.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('properties')}
            className={`px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition-all ${
              activeTab === 'properties'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Building2 className="w-4 h-4" />
            Property Listings ({properties.length})
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {['Pending', 'Approved', 'Rejected', 'All'].map((st) => {
            const current = activeTab === 'sellers' ? sellerFilter : propertyFilter;
            const setter = activeTab === 'sellers' ? setSellerFilter : setPropertyFilter;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setter(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  current === st
                    ? 'bg-indigo-100 text-indigo-700'
                    : 'text-slate-500 hover:bg-slate-100'
                }`}
              >
                {st}
              </button>
            );
          })}
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 flex justify-center">
          <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
        </div>
      ) : activeTab === 'sellers' ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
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
                    <th className="py-3.5 px-4">Role & Company</th>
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
                            seller.role
                          )}`}
                        >
                          {seller.role}
                        </span>
                        {seller.companyName && (
                          <p className="text-xs font-medium text-slate-600 mt-1">
                            {seller.companyName}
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
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-50"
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
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold disabled:opacity-50"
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
      ) : (
        <div className="space-y-4">
          {properties.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500 text-sm">
              No property listings found in the <strong>{propertyFilter}</strong> queue.
            </div>
          ) : (
            properties.map((prop) => (
              <div
                key={prop._id}
                className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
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
                      <strong className="text-indigo-600">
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
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
                  >
                    Preview <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                  {prop.approvalStatus !== 'Approved' && (
                    <button
                      type="button"
                      disabled={processingId === prop._id}
                      onClick={() => handlePropertyDecision(prop._id, 'Approved')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-50"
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
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold disabled:opacity-50"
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
      )}
    </div>
  );
}
