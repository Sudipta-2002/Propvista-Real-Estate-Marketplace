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
import { getRoleBadgeClass, getStatusBadgeClass, getUserRoleLabel, optimizeImageUrl } from '../utils/formatters';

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
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-teal-700 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Link>
        <span className="text-xs font-semibold text-slate-400">
          Member since {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—'}
        </span>
      </div>

      {/* Luxury Architectural Profile Header Card */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
        <div className="h-36 sm:h-44 relative overflow-hidden bg-slate-950">
          <img
            src={optimizeImageUrl('https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=800&fm=webp&q=75', 800)}
            alt="Luxury modern residential skyline"
            className="w-full h-full object-cover brightness-105 saturate-115"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-900/35 to-slate-950/20" />
          <div className="absolute top-3.5 right-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-950/55 backdrop-blur-md border border-white/20 text-[11px] font-bold text-amber-300 shadow-sm">
            <Building2 className="w-3.5 h-3.5 text-teal-300" />
            PropVista Verified Account
          </div>
        </div>
        <div className="px-5 sm:px-6 pb-6 pt-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start sm:items-end gap-4 min-w-0">
              <div className="relative shrink-0 -mt-14 sm:-mt-16 z-10">
                {photoPreview ? (
                  <img
                    src={optimizeImageUrl(photoPreview, 400)}
                    alt={user?.name}
                    className="w-24 h-24 rounded-2xl object-cover border-4 border-white shadow-lg bg-white"
                  />
                ) : (
                  <div className="w-24 h-24 rounded-2xl border-4 border-white shadow-lg bg-gradient-to-br from-slate-900 via-teal-800 to-teal-600 text-white text-3xl font-extrabold flex items-center justify-center">
                    {user?.name?.charAt(0).toUpperCase() || <UserCircle className="w-10 h-10" />}
                  </div>
                )}

                <label
                  className="absolute -bottom-2 -right-2 w-9 h-9 rounded-xl bg-teal-700 hover:bg-teal-800 text-white flex items-center justify-center shadow-md cursor-pointer transition-colors"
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
              {user?.partnerCode && (
                <span className="whitespace-nowrap px-3 py-1 rounded-full text-xs font-mono font-bold bg-amber-50 text-amber-800 border border-amber-200">
                  Partner Code: {user.partnerCode}
                </span>
              )}
              {user?.agencyCode && (
                <span className="whitespace-nowrap px-3 py-1 rounded-full text-xs font-mono font-bold bg-teal-50 text-teal-800 border border-teal-200">
                  Agency Code: {user.agencyCode}
                </span>
              )}
              {user?.agentId && (
                <span className="whitespace-nowrap px-3 py-1 rounded-full text-xs font-mono font-bold bg-slate-100 text-slate-800 border border-slate-200">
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
        className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-8 space-y-6"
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
                <Mail className="w-3.5 h-3.5 text-teal-700" />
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
                <Phone className="w-3.5 h-3.5 text-teal-700" />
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
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium focus:outline-none focus:border-teal-600 focus:bg-white"
            />
          </div>

          {!isBuyer && (
            <>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  <Briefcase className="w-3.5 h-3.5 inline mr-1 text-teal-700" />
                  Designation / Professional Title
                </label>
                <input
                  type="text"
                  value={form.designation}
                  onChange={(e) => setForm({ ...form, designation: e.target.value })}
                  placeholder="e.g. Senior Property Advisor"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium focus:outline-none focus:border-teal-600 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  <Building2 className="w-3.5 h-3.5 inline mr-1 text-teal-700" />
                  Company / Agency / Organization
                </label>
                <input
                  type="text"
                  value={form.companyName}
                  onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                  placeholder="e.g. Skyline Realty Group"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium focus:outline-none focus:border-teal-600 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  <Award className="w-3.5 h-3.5 inline mr-1 text-amber-600" />
                  RERA / License ID (Optional)
                </label>
                <input
                  type="text"
                  value={form.reraNumber}
                  onChange={(e) => setForm({ ...form, reraNumber: e.target.value })}
                  placeholder="e.g. WBRERA/A/KOL/2025/00123"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium focus:outline-none focus:border-teal-600 focus:bg-white"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              <MapPin className="w-3.5 h-3.5 inline mr-1 text-amber-600" />
              City
            </label>
            <input
              type="text"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              placeholder="e.g. Kolkata"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium focus:outline-none focus:border-teal-600 focus:bg-white"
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
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium focus:outline-none focus:border-teal-600 focus:bg-white"
              />
            </div>
          )}

          <div className={isBuyer ? 'sm:col-span-2' : ''}>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              <Languages className="w-3.5 h-3.5 inline mr-1 text-teal-700" />
              Languages Spoken (comma separated)
            </label>
            <input
              type="text"
              value={form.languages}
              onChange={(e) => setForm({ ...form, languages: e.target.value })}
              placeholder="e.g. English, Bengali, Hindi"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium focus:outline-none focus:border-teal-600 focus:bg-white"
            />
          </div>

          {!isBuyer && (
            <>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  <Globe className="w-3.5 h-3.5 inline mr-1 text-teal-700" />
                  Website / LinkedIn URL
                </label>
                <input
                  type="text"
                  value={form.website}
                  onChange={(e) => setForm({ ...form, website: e.target.value })}
                  placeholder="https://yourportfolio.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium focus:outline-none focus:border-teal-600 focus:bg-white"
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
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium focus:outline-none focus:border-teal-600 focus:bg-white"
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
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-teal-600 focus:bg-white"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-slate-900 via-teal-800 to-teal-700 hover:from-slate-950 hover:to-teal-800 text-white font-bold text-sm shadow-lg shadow-teal-900/15 disabled:opacity-60 transition-all"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving Profile...' : 'Save Profile Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
