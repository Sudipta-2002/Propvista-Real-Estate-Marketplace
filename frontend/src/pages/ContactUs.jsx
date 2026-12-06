import { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Send,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { optimizeImageUrl } from '../utils/formatters';

export default function ContactUs() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: '',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const validate = () => {
    const next = {};
    if (!form.name.trim() || form.name.trim().length < 2) {
      next.name = 'Full name is required (min 2 characters)';
    }
    if (!form.email.trim() || !/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      next.email = 'Please enter a valid email address';
    }
    if (!/^\d{10}$/.test(form.phone)) {
      next.phone = 'Phone number must be exactly 10 digits';
    }
    if (!form.subject.trim()) {
      next.subject = 'Please enter a subject';
    }
    if (!form.message.trim() || form.message.trim().length < 5) {
      next.message = 'Please enter your message (min 5 characters)';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleField = (field, value) => {
    const cleanVal = field === 'phone' ? value.replace(/\D/g, '').slice(0, 10) : value;
    setForm((prev) => ({ ...prev, [field]: cleanVal }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) {
      toast.error('Please fix the highlighted fields');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post('/contact', {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone,
        subject: form.subject.trim(),
        message: form.message.trim(),
      });
      toast.success(data.message);
      setSubmitted(true);
      setForm({ name: '', email: '', phone: '', subject: '', message: '' });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to send message');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-slate-50/80">
      {/* Midnight Slate Header Banner */}
      <section className="bg-slate-950 text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(15,118,110,0.25),transparent_55%)] pointer-events-none" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 text-center space-y-3 relative z-10 animate-fade-up">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-slate-900 border border-slate-700 text-xs font-bold uppercase tracking-wider text-amber-400">
            <MessageSquare className="w-3.5 h-3.5 text-amber-400" />
            Contact Us
          </span>
          <h1 className="font-heading text-3xl sm:text-5xl font-extrabold">
            Get In Touch With PropVista
          </h1>
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl mx-auto">
            Have questions about seller onboarding, agency partnerships, or property listings? Send
            us a message and our Admin support team will respond promptly.
          </p>
        </div>
      </section>

      {/* Content Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Office Details + Animated Building Photo */}
          <div className="lg:col-span-5 space-y-5 animate-slide-left">
            <div className="group rounded-3xl overflow-hidden border border-slate-200 shadow-sm bg-white">
              <div className="relative h-56 overflow-hidden bg-slate-950 animate-zoom-reveal">
                <img
                  src={optimizeImageUrl('https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=800&fm=webp&q=75', 800)}
                  alt="PropVista headquarters building"
                  className="w-full h-full object-cover brightness-105 group-hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-900/20 to-transparent pointer-events-none" />
                <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-950/80 backdrop-blur-md border border-white/20 text-[11px] font-bold text-white animate-float-slow">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    Support Desk Online
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-amber-400/90 text-slate-950 text-[10px] font-extrabold uppercase tracking-wider">
                    Kolkata HQ
                  </span>
                </div>
              </div>

              <div className="p-6 space-y-4">
                <h2 className="font-heading text-lg font-extrabold text-slate-900">
                  Our Corporate Desk
                </h2>

                <div className="space-y-3 text-sm text-slate-600">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                      <MapPin className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900">Head Office</p>
                      <p className="text-xs">
                        Tower 4, Sector V, Salt Lake Electronics Complex, Kolkata 700091
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
                      <Phone className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900">Support Helpline</p>
                      <p className="text-xs">+91 98300 10000</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-800 flex items-center justify-center shrink-0">
                      <Mail className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900">Email Support</p>
                      <p className="text-xs">support@propvista.in</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                      <Clock className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900">Working Hours</p>
                      <p className="text-xs">Monday – Saturday, 9:30 AM – 7:30 PM IST</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Get In Touch Form */}
          <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 animate-slide-right animate-delay-100">
            <div className="mb-6">
              <h2 className="text-2xl font-extrabold text-slate-900">Get In Touch</h2>
              <p className="text-xs text-slate-500 mt-1">
                Fill out the form below—your inquiry goes directly to the PropVista Admin team.
              </p>
            </div>

            {submitted && (
              <div className="mb-6 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div className="text-xs text-emerald-900">
                  <p className="font-extrabold">Message Delivered!</p>
                  <p className="mt-0.5">
                    Your inquiry has been saved and is now visible to our Admin team. We will get
                    back to you shortly.
                  </p>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Full Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => handleField('name', e.target.value)}
                    placeholder="e.g. Anirban Das"
                    className={`w-full px-3.5 py-2.5 rounded-xl border bg-slate-50 text-sm font-medium focus:outline-none focus:bg-white ${
                      errors.name
                        ? 'border-rose-400 focus:border-rose-500'
                        : 'border-slate-200 focus:border-teal-600'
                    }`}
                  />
                  {errors.name && (
                    <p className="mt-1 text-[11px] font-semibold text-rose-600">{errors.name}</p>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-slate-700">
                      Phone Number <span className="text-rose-500">*</span>
                    </label>
                    <span className="text-[11px] text-slate-400">{form.phone.length}/10</span>
                  </div>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    required
                    value={form.phone}
                    onChange={(e) => handleField('phone', e.target.value)}
                    placeholder="10-digit mobile number"
                    className={`w-full px-3.5 py-2.5 rounded-xl border bg-slate-50 text-sm font-medium focus:outline-none focus:bg-white ${
                      errors.phone
                        ? 'border-rose-400 focus:border-rose-500'
                        : 'border-slate-200 focus:border-teal-600'
                    }`}
                  />
                  {errors.phone && (
                    <p className="mt-1 text-[11px] font-semibold text-rose-600">{errors.phone}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Email Address <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => handleField('email', e.target.value)}
                    placeholder="you@example.com"
                    className={`w-full px-3.5 py-2.5 rounded-xl border bg-slate-50 text-sm font-medium focus:outline-none focus:bg-white ${
                      errors.email
                        ? 'border-rose-400 focus:border-rose-500'
                        : 'border-slate-200 focus:border-teal-600'
                    }`}
                  />
                  {errors.email && (
                    <p className="mt-1 text-[11px] font-semibold text-rose-600">{errors.email}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Subject <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={form.subject}
                    onChange={(e) => handleField('subject', e.target.value)}
                    placeholder="e.g. Agency Onboarding / Listing Help"
                    className={`w-full px-3.5 py-2.5 rounded-xl border bg-slate-50 text-sm font-medium focus:outline-none focus:bg-white ${
                      errors.subject
                        ? 'border-rose-400 focus:border-rose-500'
                        : 'border-slate-200 focus:border-teal-600'
                    }`}
                  />
                  {errors.subject && (
                    <p className="mt-1 text-[11px] font-semibold text-rose-600">{errors.subject}</p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Message <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows="4"
                  required
                  value={form.message}
                  onChange={(e) => handleField('message', e.target.value)}
                  placeholder="Tell us how we can assist you..."
                  className={`w-full px-3.5 py-2.5 rounded-xl border bg-slate-50 text-sm focus:outline-none focus:bg-white ${
                    errors.message
                      ? 'border-rose-400 focus:border-rose-500'
                      : 'border-slate-200 focus:border-teal-600'
                  }`}
                />
                {errors.message && (
                  <p className="mt-1 text-[11px] font-semibold text-rose-600">{errors.message}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-semibold text-sm shadow-sm hover:shadow-md disabled:opacity-60 transition-all inline-flex items-center justify-center gap-2"
              >
                <Send className="w-4 h-4" />
                {submitting ? 'Sending Message...' : 'Send Message'}
              </button>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}
