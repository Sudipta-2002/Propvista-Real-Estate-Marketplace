import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Building2, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { SELLER_ROLES } from '../utils/formatters';

const REGISTER_ROLES = ['Buyer', ...SELLER_ROLES];

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    role: 'Buyer',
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

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleFieldChange = (field, value) => {
    const nextValue =
      field === 'phone' ? value.replace(/\D/g, '').slice(0, 10) : value;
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
      const res = await register({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone,
        password: form.password,
        role: form.role,
      });

      if (res.user.approvalStatus === 'Pending') {
        toast.success(
          'Account created! Awaiting Admin approval before you can publish properties.',
          { duration: 5000 }
        );
      } else {
        toast.success(res.message);
      }
      navigate('/dashboard');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gradient-to-br from-sky-50 via-indigo-50/40 to-emerald-50 py-10 px-4 sm:px-6 flex items-center justify-center">
      <div className="max-w-xl w-full p-[2.5px] rounded-3xl bg-gradient-to-br from-indigo-500 via-sky-500 to-emerald-500 shadow-2xl shadow-indigo-500/15">
        <div className="bg-white rounded-[22px] p-6 sm:p-8">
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
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-4">
              Create Your Account
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              All fields are mandatory. Select your marketplace role to get started.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            noValidate
            className="space-y-4 p-5 rounded-2xl border border-indigo-100 bg-slate-50/50"
          >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Full Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => handleFieldChange('name', e.target.value)}
                placeholder="e.g. Aarav Sen"
                className={`w-full px-3.5 py-2.5 rounded-xl border bg-slate-50 text-sm font-medium focus:outline-none focus:bg-white ${
                  errors.name ? 'border-rose-400 focus:border-rose-500' : 'border-slate-200 focus:border-indigo-500'
                }`}
              />
              {errors.name && <p className="mt-1 text-[11px] font-semibold text-rose-600">{errors.name}</p>}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-slate-700">
                  Phone Number (10 Digits) <span className="text-rose-500">*</span>
                </label>
                <span className="text-[11px] font-semibold text-slate-400">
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
                className={`w-full px-3.5 py-2.5 rounded-xl border bg-slate-50 text-sm font-medium focus:outline-none focus:bg-white ${
                  errors.phone ? 'border-rose-400 focus:border-rose-500' : 'border-slate-200 focus:border-indigo-500'
                }`}
              />
              {errors.phone && (
                <p className="mt-1 text-[11px] font-semibold text-rose-600">{errors.phone}</p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Email Address <span className="text-rose-500">*</span>
            </label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => handleFieldChange('email', e.target.value)}
              placeholder="aarav@example.com"
              className={`w-full px-3.5 py-2.5 rounded-xl border bg-slate-50 text-sm font-medium focus:outline-none focus:bg-white ${
                errors.email ? 'border-rose-400 focus:border-rose-500' : 'border-slate-200 focus:border-indigo-500'
              }`}
            />
            {errors.email && (
              <p className="mt-1 text-[11px] font-semibold text-rose-600">{errors.email}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-slate-700">
                  Password <span className="text-rose-500">*</span>
                </label>
                <span className="text-[11px] font-semibold text-slate-400">Min 6 chars</span>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  minLength={6}
                  required
                  value={form.password}
                  onChange={(e) => handleFieldChange('password', e.target.value)}
                  placeholder="Min 6 characters"
                  className={`w-full pl-3.5 pr-10 py-2.5 rounded-xl border bg-slate-50 text-sm font-medium focus:outline-none focus:bg-white ${
                    errors.password ? 'border-rose-400 focus:border-rose-500' : 'border-slate-200 focus:border-indigo-500'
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
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Account Role <span className="text-rose-500">*</span>
              </label>
              <select
                required
                value={form.role}
                onChange={(e) => handleFieldChange('role', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-bold text-slate-800 focus:outline-none focus:border-indigo-500 focus:bg-white"
              >
                {REGISTER_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {isSellerRole && (
            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-2.5">
              <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-xs text-amber-900">
                <p className="font-bold">Admin Approval Required for Sellers</p>
                <p className="mt-0.5">
                  As a <strong>{form.role}</strong>, your account starts with{' '}
                  <strong>Pending</strong> status. An Admin or Super Admin will approve your
                  onboarding before your property listings can go live.
                </p>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-emerald-600 hover:from-indigo-700 hover:to-emerald-700 text-white font-bold text-sm shadow-lg shadow-indigo-500/20 disabled:opacity-60 transition-all"
          >
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

          <p className="mt-6 pt-5 border-t border-slate-100 text-center text-sm text-slate-600">
            Already registered?{' '}
            <Link to="/login" className="font-bold text-indigo-600 hover:text-indigo-700">
              Sign in here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
