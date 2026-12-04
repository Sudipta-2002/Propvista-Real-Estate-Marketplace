import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, LogIn, Sparkles, UserCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { getRoleBadgeClass } from '../utils/formatters';

const DEMO_ACCOUNTS = [
  { role: 'Super Admin', email: 'superadmin@marketplace.com', phone: '9830010001' },
  { role: 'Admin', email: 'admin@marketplace.com', phone: '9830010002' },
  { role: 'Individual Owner', email: 'owner@marketplace.com', phone: '9830010003' },
  { role: 'Individual Agent', email: 'agent@marketplace.com', phone: '9830010004' },
  { role: 'Agency', email: 'agency@marketplace.com', phone: '9830010005' },
  { role: 'Individual Agent', label: 'Agency Sub-Agent 1', email: 'subagent1@marketplace.com', phone: '9830010009' },
  { role: 'Channel Partner', email: 'partner@marketplace.com', phone: '9830010006' },
  { role: 'Builder', email: 'builder@marketplace.com', phone: '9830010007' },
  { role: 'Buyer', email: 'buyer@marketplace.com', phone: '9830010008' },
];

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!identifier.trim() || !password) {
      toast.error('Please enter your email/phone and password');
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
      toast.error(error.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickFill = (value) => {
    setIdentifier(value);
    setPassword('Password@123');
    toast.success(`Filled credentials for ${value}`);
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gradient-to-br from-indigo-50 via-white to-emerald-50 py-12 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        {/* Login Form */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xl shadow-indigo-500/5 p-6 sm:p-8">
          <div className="mb-6">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold mb-3">
              <LogIn className="w-3.5 h-3.5" />
              Secure JWT Sign In
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              Welcome Back to PropVista
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Sign in using your registered <strong>Email Address</strong> or{' '}
              <strong>10-digit Phone Number</strong>.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Email Address or 10-Digit Phone Number
              </label>
              <div className="relative">
                <UserCheck className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="you@example.com or 9830010008"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium focus:outline-none focus:border-indigo-500 focus:bg-white transition-colors"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-slate-700">Password</label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-bold text-indigo-600 hover:text-indigo-700 hover:underline"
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
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-10 pr-10 py-3 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium focus:outline-none focus:border-indigo-500 focus:bg-white transition-colors"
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
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-700 hover:to-sky-700 text-white font-bold text-sm shadow-lg shadow-indigo-500/20 disabled:opacity-60 transition-all"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            New to PropVista?{' '}
            <Link to="/register" className="font-bold text-indigo-600 hover:text-indigo-700">
              Create an account
            </Link>
          </p>
        </div>

        {/* Quick Demo Credentials Panel */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8">
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="w-5 h-5 text-amber-500" />
            <h2 className="text-lg font-extrabold text-slate-900">
              Quick Demo Credentials (All 8 Roles)
            </h2>
          </div>
          <p className="text-xs text-slate-500 mb-4">
            Click any role&apos;s email or phone below to autofill with password{' '}
            <code className="px-1.5 py-0.5 rounded bg-slate-100 font-bold text-slate-800">
              Password@123
            </code>
            .
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {DEMO_ACCOUNTS.map((acc) => (
              <div
                key={acc.email}
                className="p-3 rounded-xl border border-slate-200 hover:border-indigo-300 bg-slate-50/40 transition-all space-y-1.5"
              >
                <span
                  className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold border ${getRoleBadgeClass(
                    acc.role
                  )}`}
                >
                  {acc.label || acc.role}
                </span>
                <button
                  type="button"
                  onClick={() => handleQuickFill(acc.email)}
                  className="block w-full text-left text-xs font-semibold text-slate-700 truncate hover:text-indigo-700"
                >
                  {acc.email}
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickFill(acc.phone)}
                  className="block w-full text-left text-[11px] font-medium text-emerald-700 hover:underline"
                >
                  Ph: {acc.phone}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
