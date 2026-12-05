import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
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

    setLoading(true);
    try {
      const res = await login(identifier.trim(), password);
      toast.success(`Welcome back, ${res.user.name}!`);
      if (['Admin', 'Super Admin'].includes(res.user.role)) {
        navigate('/admin');
      } else {
        navigate('/dashboard');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gradient-to-br from-indigo-50 via-sky-50/50 to-emerald-50 py-12 px-4 sm:px-6 flex items-center">
      <div className="max-w-5xl w-full mx-auto bg-white rounded-3xl border border-slate-200/90 shadow-2xl shadow-indigo-500/10 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left Attractive Showcase Panel */}
        <div className="lg:col-span-5 relative hero-gradient text-white p-8 flex flex-col justify-between overflow-hidden">
          <img
            src="https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1000&q=80"
            alt="Modern architecture"
            className="absolute inset-0 w-full h-full object-cover opacity-20 mix-blend-overlay"
          />
          <div className="relative z-10 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/20 backdrop-blur-sm text-xs font-bold">
              <Building2 className="w-4 h-4 text-amber-300" />
              PropVista Marketplace
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight">
              Your Trusted Hub for Verified Real Estate
            </h2>
            <p className="text-sm text-indigo-100 leading-relaxed">
              Manage property listings, respond to buyer inquiries, coordinate site visits without
              double-booking, and grow with confidence.
            </p>
          </div>

          <div className="relative z-10 mt-8 space-y-3 pt-6 border-t border-white/20">
            <div className="flex items-center gap-2.5 text-xs font-semibold text-white">
              <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
              Admin-Approved Sellers &amp; Listings
            </div>
            <div className="flex items-center gap-2.5 text-xs font-semibold text-white">
              <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
              Conflict-Free Site Visit Scheduling
            </div>
            <div className="flex items-center gap-2.5 text-xs font-semibold text-white">
              <ShieldCheck className="w-4 h-4 text-amber-300 shrink-0" />
              Direct Buyer-to-Seller Lead Pipeline
            </div>
          </div>
        </div>

        {/* Right Clean Sign-In Form */}
        <div className="lg:col-span-7 p-7 sm:p-10 flex flex-col justify-center">
          <div className="max-w-md w-full mx-auto">
            <div className="mb-7">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                Welcome Back
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                Sign in to access your PropVista account and dashboard.
              </p>
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Email or Phone <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-indigo-500 absolute left-3.5 top-3.5" />
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => {
                      setIdentifier(e.target.value);
                      if (errors.identifier) setErrors((prev) => ({ ...prev, identifier: '' }));
                    }}
                    placeholder="Enter your email or phone"
                    className={`w-full pl-10 pr-4 py-3 rounded-xl border bg-slate-50 text-sm font-medium focus:outline-none focus:bg-white transition-colors ${
                      errors.identifier
                        ? 'border-rose-400 focus:border-rose-500'
                        : 'border-slate-200 focus:border-indigo-500'
                    }`}
                  />
                </div>
                {errors.identifier && (
                  <p className="mt-1 text-[11px] font-semibold text-rose-600">
                    {errors.identifier}
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-slate-700">
                    Password <span className="text-rose-500">*</span>
                  </label>
                  <Link
                    to="/forgot-password"
                    className="text-xs font-bold text-indigo-600 hover:text-indigo-700 hover:underline"
                  >
                    Forgot Password?
                  </Link>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-indigo-500 absolute left-3.5 top-3.5" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errors.password) setErrors((prev) => ({ ...prev, password: '' }));
                    }}
                    placeholder="Enter your password"
                    className={`w-full pl-10 pr-10 py-3 rounded-xl border bg-slate-50 text-sm font-medium focus:outline-none focus:bg-white transition-colors ${
                      errors.password
                        ? 'border-rose-400 focus:border-rose-500'
                        : 'border-slate-200 focus:border-indigo-500'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-3.5 text-slate-400 hover:text-slate-600"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.password && (
                  <p className="mt-1 text-[11px] font-semibold text-rose-600">{errors.password}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-indigo-600 via-sky-600 to-emerald-600 hover:opacity-95 text-white font-bold text-sm shadow-lg shadow-indigo-500/25 disabled:opacity-60 transition-all inline-flex items-center justify-center gap-2"
              >
                {loading ? 'Signing in...' : 'Sign In'}
                {!loading && <ArrowRight className="w-4 h-4" />}
              </button>
            </form>

            <div className="mt-7 pt-6 border-t border-slate-100 text-center">
              <p className="text-sm text-slate-600">
                Don&apos;t have an account yet?{' '}
                <Link to="/register" className="font-bold text-indigo-600 hover:text-indigo-700">
                  Create Account
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
