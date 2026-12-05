import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  Briefcase,
  Building2,
  Camera,
  Globe,
  Languages,
  Lock,
  Mail,
  MapPin,
  Phone,
  Save,
  ShieldCheck,
  UserCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { getRoleBadgeClass, getStatusBadgeClass, getUserRoleLabel } from '../utils/formatters';

export default function Profile() {
  const { user, refreshUser, updateUserSession } = useAuth();
  const isBuyer = user?.role === 'Buyer';

  const [form, setForm] = useState({
    name: '',
    designation: '',
    companyName: '',
    city: '',
    address: '',
    experienceYears: '0',
    reraNumber: '',
    languages: '',
    website: '',
    bio: '',
  });
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    refreshUser();
  }, []);

  useEffect(() => {
    if (user) {
      setForm({
        name: user.name || '',
        designation: user.designation || '',
        companyName: user.companyName || '',
        city: user.city || '',
        address: user.address || '',
        experienceYears: String(user.experienceYears ?? 0),
        reraNumber: user.reraNumber || '',
        languages: Array.isArray(user.languages) ? user.languages.join(', ') : '',
        website: user.website || '',
        bio: user.bio || '',
      });
      setPhotoPreview(user.profilePicture || '');
    }
  }, [user]);

  const handlePhotoSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please select a valid image file (JPG, PNG, WEBP)');
      return;
    }
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || form.name.trim().length < 2) {
      toast.error('Full name must be at least 2 characters');
      return;
    }

    setSaving(true);
    try {
      const formData = new FormData();
      const fieldsToSend = isBuyer
        ? ['name', 'city', 'languages', 'bio']
        : Object.keys(form);
      fieldsToSend.forEach((key) => {
        formData.append(key, form[key] ?? '');
      });
      if (photoFile) {
        formData.append('profilePicture', photoFile);
      }

      const { data } = await api.put('/auth/profile', formData);
      updateUserSession(data.user);
      setPhotoFile(null);
      toast.success(data.message);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-indigo-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Link>
        <span className="text-xs font-semibold text-slate-400">
          Member since {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—'}
        </span>
      </div>

      {/* Vibrant Profile Header Card */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="h-28 hero-gradient relative" />
        <div className="px-5 sm:px-6 pb-6 pt-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start sm:items-end gap-4 min-w-0">
              <div className="relative shrink-0 -mt-14 sm:-mt-16">
                {photoPreview ? (
                  <img
                    src={photoPreview}
                    alt={user?.name}
                    className="w-24 h-24 rounded-2xl object-cover border-4 border-white shadow-lg bg-white"
                  />
                ) : (
                  <div className="w-24 h-24 rounded-2xl border-4 border-white shadow-lg bg-gradient-to-br from-indigo-600 to-emerald-500 text-white text-3xl font-extrabold flex items-center justify-center">
                    {user?.name?.charAt(0).toUpperCase() || <UserCircle className="w-10 h-10" />}
                  </div>
                )}

                <label
                  className="absolute -bottom-2 -right-2 w-9 h-9 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white flex items-center justify-center shadow-md cursor-pointer transition-colors"
                  title="Upload profile picture"
                >
                  <Camera className="w-4 h-4" />
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoSelect}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="min-w-0 pt-0.5">
                <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 break-words leading-tight">
                  {user?.name}
                </h1>
                <p className="text-xs font-semibold text-slate-500 mt-0.5 break-words">
                  {isBuyer ? 'Buyer' : form.designation || getUserRoleLabel(user)}
                  {!isBuyer && form.companyName ? ` • ${form.companyName}` : ''}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 md:justify-end">
              <span
                className={`whitespace-nowrap px-3 py-1 rounded-full text-xs font-bold border ${getRoleBadgeClass(
                  getUserRoleLabel(user)
                )}`}
              >
                {getUserRoleLabel(user)}
              </span>
              {user?.agencyCode && (
                <span className="whitespace-nowrap px-3 py-1 rounded-full text-xs font-mono font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                  Agency Code: {user.agencyCode}
                </span>
              )}
              {user?.agentId && (
                <span className="whitespace-nowrap px-3 py-1 rounded-full text-xs font-mono font-bold bg-violet-50 text-violet-700 border border-violet-200">
                  Agent ID: {user.agentId}
                </span>
              )}
              <span
                className={`whitespace-nowrap px-3 py-1 rounded-full text-xs font-bold border ${getStatusBadgeClass(
                  user?.approvalStatus
                )}`}
              >
                <ShieldCheck className="w-3.5 h-3.5 inline mr-1 -mt-0.5" />
                {user?.approvalStatus}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Profile Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6"
      >
        <div>
          <h2 className="text-lg font-extrabold text-slate-900">
            {isBuyer ? 'Personal Profile Details' : 'Account & Professional Profile Details'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {isBuyer
              ? 'Update your name, profile photo, city, languages, and bio. Registered email and phone number are locked for account security.'
              : 'Update your name, Cloudinary profile picture, and professional credentials. Registered email and phone number are locked for account security.'}
          </p>
        </div>

        {/* Locked / Read-Only Contact Fields */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-indigo-600" />
                Email Address
              </label>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-500 bg-slate-200/80 px-2 py-0.5 rounded-full">
                <Lock className="w-2.5 h-2.5" /> Read-only
              </span>
            </div>
            <input
              type="email"
              value={user?.email || ''}
              disabled
              readOnly
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-100 text-sm font-semibold text-slate-500 cursor-not-allowed"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-emerald-600" />
                Phone Number
              </label>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-500 bg-slate-200/80 px-2 py-0.5 rounded-full">
                <Lock className="w-2.5 h-2.5" /> Read-only
              </span>
            </div>
            <input
              type="text"
              value={user?.phone || ''}
              disabled
              readOnly
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-100 text-sm font-semibold text-slate-500 cursor-not-allowed"
            />
          </div>
        </div>

        {/* Editable Fields */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Full Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium focus:outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>

          {!isBuyer && (
            <>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  <Briefcase className="w-3.5 h-3.5 inline mr-1 text-indigo-500" />
                  Designation / Professional Title
                </label>
                <input
                  type="text"
                  value={form.designation}
                  onChange={(e) => setForm({ ...form, designation: e.target.value })}
                  placeholder="e.g. Senior Property Advisor"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium focus:outline-none focus:border-indigo-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  <Building2 className="w-3.5 h-3.5 inline mr-1 text-sky-500" />
                  Company / Agency / Organization
                </label>
                <input
                  type="text"
                  value={form.companyName}
                  onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                  placeholder="e.g. Skyline Realty Group"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium focus:outline-none focus:border-indigo-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  <Award className="w-3.5 h-3.5 inline mr-1 text-amber-500" />
                  RERA / License ID (Optional)
                </label>
                <input
                  type="text"
                  value={form.reraNumber}
                  onChange={(e) => setForm({ ...form, reraNumber: e.target.value })}
                  placeholder="e.g. WBRERA/A/KOL/2025/00123"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium focus:outline-none focus:border-indigo-500 focus:bg-white"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              <MapPin className="w-3.5 h-3.5 inline mr-1 text-rose-500" />
              City
            </label>
            <input
              type="text"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              placeholder="e.g. Kolkata"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium focus:outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>

          {!isBuyer && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Years of Experience
              </label>
              <input
                type="number"
                min="0"
                max="60"
                value={form.experienceYears}
                onChange={(e) => setForm({ ...form, experienceYears: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium focus:outline-none focus:border-indigo-500 focus:bg-white"
              />
            </div>
          )}

          <div className={isBuyer ? 'sm:col-span-2' : ''}>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              <Languages className="w-3.5 h-3.5 inline mr-1 text-emerald-500" />
              Languages Spoken (comma separated)
            </label>
            <input
              type="text"
              value={form.languages}
              onChange={(e) => setForm({ ...form, languages: e.target.value })}
              placeholder="e.g. English, Bengali, Hindi"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium focus:outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>

          {!isBuyer && (
            <>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  <Globe className="w-3.5 h-3.5 inline mr-1 text-indigo-500" />
                  Website / LinkedIn URL
                </label>
                <input
                  type="text"
                  value={form.website}
                  onChange={(e) => setForm({ ...form, website: e.target.value })}
                  placeholder="https://yourportfolio.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium focus:outline-none focus:border-indigo-500 focus:bg-white"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Office / Correspondence Address
                </label>
                <input
                  type="text"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder="Street, Area, PIN"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium focus:outline-none focus:border-indigo-500 focus:bg-white"
                />
              </div>
            </>
          )}

          <div className="sm:col-span-2">
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-bold text-slate-700">
                {isBuyer ? 'Bio / About Me' : 'Professional Bio / About'}
              </label>
              <span className="text-[11px] text-slate-400">{form.bio.length}/500</span>
            </div>
            <textarea
              rows="3"
              maxLength={500}
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              placeholder={
                isBuyer
                  ? 'Write a short bio about yourself or the kind of property you are looking for...'
                  : 'Tell buyers or sellers about your expertise, property focus, or requirements...'
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-emerald-600 hover:from-indigo-700 hover:to-emerald-700 text-white font-bold text-sm shadow-lg shadow-indigo-500/20 disabled:opacity-60 transition-all"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving Profile...' : 'Save Profile Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
