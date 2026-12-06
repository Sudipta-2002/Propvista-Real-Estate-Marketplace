import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  ShieldCheck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import logo from '../assets/logo.webp';
import { getPostAuthRedirect } from '../components/PublicOnlyRoute';
import { useAuth } from '../context/AuthContext';
import { SELLER_ROLES, optimizeImageUrl } from '../utils/formatters';

const REGISTER_ROLES = ['Buyer', ...SELLER_ROLES];

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    role: 'Buyer',
    agencyCode: '',
    companyName: '',
  });
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const isSellerRole = SELLER_ROLES.includes(form.role);

  const validateForm = () => {
    const nextErrors = {};

    if (!form.name.trim() || form.name.trim().length < 2) {
      nextErrors.name = 'Full name is required (minimum 2 characters)';
    }
    if (!/^\d{10}$/.test(form.phone)) {
      nextErrors.phone = 'Phone number must be exactly 10 digits';
    }
    if (!form.email.trim() || !/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      nextErrors.email = 'Please enter a valid email address';
    }
    if (!form.password || form.password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters';
    }
    if (!form.role) {
      nextErrors.role = 'Please select an account role';
    }
    if (form.role === 'Agency' && form.agencyCode.trim().length < 3) {
      nextErrors.agencyCode = 'Agency Code is required (min 3 characters, e.g. AG-ROYAL-01)';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleFieldChange = (field, value) => {
    const nextValue =
      field === 'phone'
        ? value.replace(/\D/g, '').slice(0, 10)
        : field === 'agencyCode'
          ? value.toUpperCase().replace(/\s+/g, '')
          : value;
    setForm((prev) => ({ ...prev, [field]: nextValue }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) {
      toast.error('Please fix the highlighted validation errors');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone,
        password: form.password,
        role: form.role,
      };
      if (form.role === 'Agency') {
        payload.agencyCode = form.agencyCode.trim().toUpperCase();
      }
      if (isSellerRole && form.companyName.trim()) {
        payload.companyName = form.companyName.trim();
      }
      const res = await register(payload);

      if (res.user.approvalStatus === 'Pending') {
        toast.success(
          'Account created! Awaiting Admin approval before you can publish properties.',
          { duration: 5000 }
        );
      } else {
        toast.success(res.message);
      }
      navigate(getPostAuthRedirect(location), { replace: true });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-72px)] bg-slate-50 grid grid-cols-1 lg:grid-cols-12">
      {/* Left Side: Visual Architectural Showcase (Hidden on mobile) */}
      <div className="hidden lg:flex lg:col-span-5 relative overflow-hidden bg-[#1E1B4B] text-white p-10 xl:p-12 flex-col justify-between">
        <img
          src={optimizeImageUrl('https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=800&fm=webp&q=75', 800)}
          alt="Contemporary luxury villa"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#1E1B4B]/95 via-[#1E1B4B]/80 to-indigo-900/65" />

        {/* Brand */}
        <div className="relative z-10 flex items-center gap-3">
          <img
            src={logo}
            alt="PropVista Logo"
            className="w-11 h-11 rounded-xl object-cover shadow-lg bg-white border border-white/25"
          />
          <div>
            <p className="font-heading text-2xl font-extrabold tracking-tight">
              Prop<span className="text-amber-400">Vista</span>
            </p>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-indigo-200">
              Luxury &amp; Verified Realty
            </p>
          </div>
        </div>

        {/* Highlights */}
        <div className="relative z-10 space-y-5 my-8">
          <h2 className="font-heading text-3xl font-extrabold leading-tight">
            Join India&apos;s Multi-Role Real Estate Ecosystem
          </h2>
          <div className="space-y-3 text-sm text-indigo-100">
            <p className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              500+ Verified Properties across top Indian cities
            </p>
            <p className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              Tailored dashboards for Owners, Agents, Agencies &amp; Builders
            </p>
            <p className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
              Zero Double-Booking guarantee on every site visit
            </p>
          </div>
        </div>

        {/* Glassmorphic Feature Card */}
        <div className="relative z-10 p-5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
            <ShieldCheck className="w-4 h-4" />
            Admin-Verified Marketplace
          </div>
          <p className="text-xs text-indigo-50 leading-relaxed">
            Buyers get instant access to verified listings, while Seller accounts are vetted by our
            Admin desk to maintain 100% listing quality.
          </p>
        </div>
      </div>

      {/* Right Side: Clean Registration Form */}
      <div className="lg:col-span-7 flex items-center justify-center p-5 sm:p-8 lg:p-10">
        <div className="w-full max-w-xl bg-white rounded-3xl border border-slate-200/80 shadow-xl p-6 sm:p-8 space-y-5">
          {/* Header with Brand */}
          <div className="flex flex-row-reverse lg:flex-row items-center justify-end lg:justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="font-heading text-sm font-extrabold text-[#1E1B4B]">
                  Prop<span className="text-indigo-600">Vista</span>
                </span>
                <span className="text-xs text-slate-300">•</span>
                <span className="text-xs font-semibold text-indigo-600">Create Account</span>
              </div>
              <h1 className="font-heading text-2xl font-extrabold text-slate-900">
                Get Started Today
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                All fields are mandatory. Select your role to continue.
              </p>
            </div>
            <img
              src={logo}
              alt="PropVista Logo"
              className="w-10 h-10 rounded-xl object-cover border border-slate-200 bg-white shadow-sm shrink-0"
            />
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Full Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => handleFieldChange('name', e.target.value)}
                  placeholder="e.g. Aarav Sen"
                  className={`w-full px-3.5 py-2.5 rounded-xl border bg-slate-50/70 text-sm font-medium focus:outline-none focus:bg-white focus:ring-2 transition-all ${
                    errors.name
                      ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
                      : 'border-slate-200 focus:border-indigo-600 focus:ring-indigo-500/20'
                  }`}
                />
                {errors.name && (
                  <p className="mt-1 text-[11px] font-semibold text-rose-600">{errors.name}</p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Phone Number (10 Digits) <span className="text-rose-500">*</span>
                  </label>
                  <span className="text-[11px] font-medium text-slate-400">
                    {form.phone.length}/10
                  </span>
                </div>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  required
                  value={form.phone}
                  onChange={(e) => handleFieldChange('phone', e.target.value)}
                  placeholder="9830012345"
                  className={`w-full px-3.5 py-2.5 rounded-xl border bg-slate-50/70 text-sm font-medium focus:outline-none focus:bg-white focus:ring-2 transition-all ${
                    errors.phone
                      ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
                      : 'border-slate-200 focus:border-indigo-600 focus:ring-indigo-500/20'
                  }`}
                />
                {errors.phone && (
                  <p className="mt-1 text-[11px] font-semibold text-rose-600">{errors.phone}</p>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email Address <span className="text-rose-500">*</span>
              </label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => handleFieldChange('email', e.target.value)}
                placeholder="aarav@example.com"
                className={`w-full px-3.5 py-2.5 rounded-xl border bg-slate-50/70 text-sm font-medium focus:outline-none focus:bg-white focus:ring-2 transition-all ${
                  errors.email
                    ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
                    : 'border-slate-200 focus:border-indigo-600 focus:ring-indigo-500/20'
                }`}
              />
              {errors.email && (
                <p className="mt-1 text-[11px] font-semibold text-rose-600">{errors.email}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Password <span className="text-rose-500">*</span>
                  </label>
                  <span className="text-[11px] font-medium text-slate-400">Min 6 chars</span>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    minLength={6}
                    required
                    value={form.password}
                    onChange={(e) => handleFieldChange('password', e.target.value)}
                    placeholder="Min 6 characters"
                    className={`w-full pl-3.5 pr-10 py-2.5 rounded-xl border bg-slate-50/70 text-sm font-medium focus:outline-none focus:bg-white focus:ring-2 transition-all ${
                      errors.password
                        ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
                        : 'border-slate-200 focus:border-indigo-600 focus:ring-indigo-500/20'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.password && (
                  <p className="mt-1 text-[11px] font-semibold text-rose-600">{errors.password}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Account Role <span className="text-rose-500">*</span>
                </label>
                <select
                  required
                  value={form.role}
                  onChange={(e) => handleFieldChange('role', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-sm font-semibold text-slate-800 focus:outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-all"
                >
                  {REGISTER_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {form.role === 'Agency' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-indigo-50/70 border border-indigo-200/80">
                <div>
                  <label className="block text-xs font-semibold text-[#1E1B4B] mb-1.5">
                    Agency Code <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={form.agencyCode}
                    onChange={(e) => handleFieldChange('agencyCode', e.target.value)}
                    placeholder="e.g., AG-ROYAL-01"
                    className={`w-full px-3.5 py-2.5 rounded-xl border bg-white text-sm font-mono font-bold uppercase focus:outline-none focus:ring-2 transition-all ${
                      errors.agencyCode
                        ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
                        : 'border-indigo-200 focus:border-indigo-600 focus:ring-indigo-500/20'
                    }`}
                  />
                  {errors.agencyCode ? (
                    <p className="mt-1 text-[11px] font-semibold text-rose-600">
                      {errors.agencyCode}
                    </p>
                  ) : (
                    <p className="mt-1 text-[10px] text-indigo-700">
                      All sub-agents added by your agency will share this Agency Code.
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1E1B4B] mb-1.5">
                    Company / Agency / Developer Name
                  </label>
                  <div className="relative">
                    <Building2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="text"
                      value={form.companyName}
                      onChange={(e) => handleFieldChange('companyName', e.target.value)}
                      placeholder="e.g., Royal Estates Pvt Ltd"
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-indigo-200 bg-white text-sm font-medium focus:outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 transition-all"
                    />
                  </div>
                </div>
              </div>
            )}

            {isSellerRole && form.role !== 'Agency' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Company / Agency / Developer Name (Optional)
                </label>
                <div className="relative">
                  <Building2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    value={form.companyName}
                    onChange={(e) => handleFieldChange('companyName', e.target.value)}
                    placeholder="e.g. Skyline Realty Group"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-sm font-medium focus:outline-none focus:bg-white focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 transition-all"
                  />
                </div>
              </div>
            )}

            {isSellerRole && (
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-2.5">
                <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-900">
                  <p className="font-bold">Admin Approval Required for Sellers</p>
                  <p className="mt-0.5">
                    As a <strong>{form.role}</strong>, your account starts with{' '}
                    <strong>Pending</strong> status until approved by an Admin or Super Admin.
                  </p>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-sm hover:shadow-md disabled:opacity-60 transition-all inline-flex items-center justify-center gap-2"
            >
              {loading ? 'Creating Account...' : 'Create Account'}
              {!loading && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

          <div className="pt-4 border-t border-slate-100 text-center">
            <p className="text-xs text-slate-600">
              Already registered?{' '}
              <Link
                to={`/login${location.search || ''}`}
                state={location.state}
                className="font-bold text-indigo-600 hover:text-indigo-700"
              >
                Sign in here
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
