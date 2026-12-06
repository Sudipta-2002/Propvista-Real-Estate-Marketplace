import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  Star,
} from 'lucide-react';
import toast from 'react-hot-toast';
import logo from '../assets/logo.webp';
import { getPostAuthRedirect } from '../components/PublicOnlyRoute';
import { useAuth } from '../context/AuthContext';
import { optimizeImageUrl } from '../utils/formatters';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [authError, setAuthError] = useState('');
  const [loading, setLoading] = useState(false);

  const validateForm = () => {
    const nextErrors = {};
    const trimmed = identifier.trim();

    if (!trimmed) {
      nextErrors.identifier = 'Please enter your email or phone number';
    } else if (trimmed.includes('@')) {
      if (!/^\S+@\S+\.\S+$/.test(trimmed)) {
        nextErrors.identifier = 'Please enter a valid email address';
      }
    } else {
      const digitsOnly = trimmed.replace(/\D/g, '');
      if (digitsOnly.length !== 10) {
        nextErrors.identifier = 'Please enter a valid email or 10-digit phone number';
      }
    }

    if (!password) {
      nextErrors.password = 'Password is required';
    } else if (password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) {
      toast.error('Please fix the highlighted fields');
      return;
    }

    setAuthError('');
    setLoading(true);
    try {
      const res = await login(identifier.trim(), password);
      toast.success(`Welcome back, ${res.user.name}!`);
      navigate(getPostAuthRedirect(location), { replace: true });
    } catch (error) {
      const msg = error.response?.data?.message || 'Invalid credentials';
      setAuthError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-72px)] bg-slate-50 grid grid-cols-1 lg:grid-cols-12">
      {/* Left Side: Visual Architectural Showcase (Hidden on mobile) */}
      <div className="hidden lg:flex lg:col-span-6 relative overflow-hidden bg-[#1E1B4B] text-white p-10 xl:p-14 flex-col justify-between">
        <img
          src={optimizeImageUrl('https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=800&fm=webp&q=75', 800)}
          alt="Luxury modern estate"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#1E1B4B]/95 via-[#1E1B4B]/80 to-indigo-900/65" />

        {/* Brand Header */}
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

        {/* Center Headline & Trust Stats */}
        <div className="relative z-10 space-y-6 my-8">
          <h2 className="font-heading text-3xl xl:text-4xl font-extrabold leading-tight">
            Where Verified Properties Meet Serious Buyers
          </h2>
          <p className="text-sm text-indigo-100/90 leading-relaxed max-w-lg">
            Sign in to manage vetted property listings, track buyer inquiries across every stage,
            and coordinate conflict-free site visits.
          </p>

          <div className="grid grid-cols-3 gap-3 pt-2">
            <div className="p-3.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15">
              <p className="font-heading text-lg font-extrabold text-amber-300">500+</p>
              <p className="text-[11px] font-medium text-indigo-100 mt-0.5">Verified Properties</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15">
              <p className="font-heading text-lg font-extrabold text-emerald-300">8 Roles</p>
              <p className="text-[11px] font-medium text-indigo-100 mt-0.5">Role Ecosystem</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15">
              <p className="font-heading text-lg font-extrabold text-white">Zero</p>
              <p className="text-[11px] font-medium text-indigo-100 mt-0.5">Double-Booking</p>
            </div>
          </div>
        </div>

        {/* Bottom Glassmorphic Testimonial / Highlight Card */}
        <div className="relative z-10 p-5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1 text-amber-400">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star key={s} className="w-3.5 h-3.5 fill-amber-400" />
              ))}
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-300">
              <ShieldCheck className="w-3.5 h-3.5" />
              Verified Platform
            </span>
          </div>
          <p className="text-xs leading-relaxed text-indigo-50">
            &ldquo;PropVista streamlined our entire agency workflow—from delegating leads to
            sub-agents to preventing overlapping property tours.&rdquo;
          </p>
          <p className="text-[11px] font-bold text-amber-300">
            — Skyline Realty Group, Approved Agency Partner
          </p>
        </div>
      </div>

      {/* Right Side: Clean Auth Form */}
      <div className="lg:col-span-6 flex items-center justify-center p-5 sm:p-8 lg:p-10">
        <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200/80 shadow-xl p-6 sm:p-8 space-y-6">
          {/* Header with Brand */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="font-heading text-2xl font-extrabold text-slate-900">Sign In</h1>
              <p className="text-xs text-slate-500 mt-1">
                Access your PropVista dashboard and listings
              </p>
            </div>
            <img
              src={logo}
              alt="PropVista Logo"
              className="lg:hidden w-10 h-10 rounded-xl object-cover border border-slate-200 bg-white shadow-sm"
            />
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email or Phone <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => {
                    setIdentifier(e.target.value);
                    if (errors.identifier) setErrors((prev) => ({ ...prev, identifier: '' }));
                  }}
                  placeholder="Enter your email or 10-digit phone"
                  className={`w-full pl-10 pr-4 py-2.5 rounded-xl border bg-slate-50/70 text-sm font-medium focus:outline-none focus:bg-white focus:ring-2 transition-all ${
                    errors.identifier
                      ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
                      : 'border-slate-200 focus:border-indigo-600 focus:ring-indigo-500/20'
                  }`}
                />
              </div>
              {errors.identifier && (
                <p className="mt-1 text-[11px] font-semibold text-rose-600">{errors.identifier}</p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Password <span className="text-rose-500">*</span>
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 hover:underline"
                >
                  Forgot Password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) setErrors((prev) => ({ ...prev, password: '' }));
                  }}
                  placeholder="Enter your password"
                  className={`w-full pl-10 pr-10 py-2.5 rounded-xl border bg-slate-50/70 text-sm font-medium focus:outline-none focus:bg-white focus:ring-2 transition-all ${
                    errors.password
                      ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
                      : 'border-slate-200 focus:border-indigo-600 focus:ring-indigo-500/20'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-3 text-slate-400 hover:text-slate-600"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-[11px] font-semibold text-rose-600">{errors.password}</p>
              )}
            </div>

            {authError && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs text-rose-800 font-semibold">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{authError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-sm hover:shadow-md disabled:opacity-60 transition-all inline-flex items-center justify-center gap-2"
            >
              {loading ? 'Signing in...' : 'Sign In'}
              {!loading && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

          <div className="pt-4 border-t border-slate-100 text-center">
            <p className="text-xs text-slate-600">
              New to PropVista?{' '}
              <Link
                to={`/register${location.search || ''}`}
                state={location.state}
                className="font-bold text-indigo-600 hover:text-indigo-700"
              >
                Create Account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
