import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Building2, Eye, EyeOff, Lock, Mail } from 'lucide-react';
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
    <div className="min-h-[calc(100vh-4rem)] bg-gradient-to-br from-indigo-50 via-sky-50/50 to-emerald-50 py-12 px-4 sm:px-6 flex items-center justify-center">
      <div className="max-w-md w-full p-[2.5px] rounded-3xl bg-gradient-to-br from-indigo-500 via-sky-500 to-emerald-500 shadow-2xl shadow-indigo-500/15">
        <div className="bg-white rounded-[22px] p-7 sm:p-9">
          {/* Website Logo & Name */}
          <div className="flex flex-col items-center text-center mb-6">
            <div className="w-12 h-12 rounded-2xl hero-gradient flex items-center justify-center text-white shadow-lg shadow-indigo-500/25 mb-3">
              <Building2 className="w-6 h-6" />
            </div>
            <span className="text-2xl font-extrabold bg-gradient-to-r from-indigo-600 via-sky-600 to-emerald-600 bg-clip-text text-transparent">
              PropVista
            </span>
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
              Real Estate Marketplace
            </span>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-4">
              Welcome Back
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Sign in to access your PropVista account and dashboard.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            noValidate
            className="space-y-4 p-5 rounded-2xl border border-indigo-100 bg-slate-50/50"
          >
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
              <p className="mt-1 text-[11px] font-semibold text-rose-600">{errors.identifier}</p>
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

          <div className="mt-6 pt-5 border-t border-slate-100 text-center">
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
  );
}
