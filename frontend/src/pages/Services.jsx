import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CalendarCheck,
  ClipboardList,
  MessageSquare,
  ShieldCheck,
  Star,
  Users,
} from 'lucide-react';

const SERVICES = [
  {
    icon: Building2,
    title: 'Verified Property Discovery',
    desc: 'Search and filter approved flats, villas, commercial offices, retail shops, and RERA plots by city, locality, price range, and seller type.',
    accent: 'bg-indigo-50 text-indigo-600 border-indigo-200',
  },
  {
    icon: ShieldCheck,
    title: 'Admin Seller & Listing Vetting',
    desc: 'Every non-buyer seller and newly submitted property undergoes Admin/Super Admin review before appearing publicly to buyers.',
    accent: 'bg-emerald-50 text-emerald-600 border-emerald-200',
  },
  {
    icon: CalendarCheck,
    title: 'Conflict-Free Site Visits',
    desc: 'Buyers request tours with preferred dates and time slots. Our scheduling guard blocks overlapping confirmations automatically.',
    accent: 'bg-sky-50 text-sky-600 border-sky-200',
  },
  {
    icon: ClipboardList,
    title: 'End-to-End Lead Pipeline',
    desc: 'Inquiries convert straight into structured leads tracked across New, Contacted, Visit Scheduled, Negotiation, and Closed stages.',
    accent: 'bg-amber-50 text-amber-600 border-amber-200',
  },
  {
    icon: MessageSquare,
    title: 'Direct Buyer-Seller Messaging',
    desc: 'Buyers and sellers exchange direct replies inside each inquiry thread without losing context across phone calls.',
    accent: 'bg-purple-50 text-purple-600 border-purple-200',
  },
  {
    icon: Users,
    title: 'Multi-Agent Agency Operations',
    desc: 'Real estate agencies onboard sub-agents and delegate specific properties and buyer inquiries with dedicated agent visibility.',
    accent: 'bg-rose-50 text-rose-600 border-rose-200',
  },
];

export default function Services() {
  return (
    <div className="bg-slate-50">
      {/* Hero */}
      <section className="hero-gradient text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 text-center space-y-4">
          <span className="inline-block px-3.5 py-1 rounded-full bg-white/20 text-xs font-bold uppercase tracking-wider">
            Our Services
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold max-w-3xl mx-auto leading-tight">
            Complete Real Estate Workflows From Discovery to Closing
          </h1>
          <p className="text-sm sm:text-base text-indigo-100 max-w-2xl mx-auto">
            Whether you are buying your dream residence, leasing commercial space, or managing a
            brokerage team, PropVista provides purpose-built tools at every step.
          </p>
        </div>
      </section>

      {/* Services Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {SERVICES.map((srv) => {
            const Icon = srv.icon;
            return (
              <div
                key={srv.title}
                className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm card-hover space-y-4"
              >
                <div
                  className={`w-12 h-12 rounded-2xl border flex items-center justify-center ${srv.accent}`}
                >
                  <Icon className="w-6 h-6" />
                </div>
                <h2 className="text-lg font-extrabold text-slate-900">{srv.title}</h2>
                <p className="text-sm text-slate-600 leading-relaxed">{srv.desc}</p>
              </div>
            );
          })}
        </div>

        {/* Verified Reviews Highlight Card */}
        <div className="mt-12 bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-center">
          <div className="lg:col-span-5 h-64 lg:h-full">
            <img
              src="https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1000&q=80"
              alt="Luxury villa property"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-7 p-8 space-y-4">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
              Visit-Verified Trust
            </div>
            <h3 className="text-2xl font-extrabold text-slate-900">
              Authentic Reviews Only After Completed Tours
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Unlike open forums, PropVista unlocks property ratings and reviews strictly for
              buyers who have completed a verified site visit—giving future buyers trustworthy
              insights and rewarding great sellers.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold transition-colors"
              >
                Browse Listings
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-bold transition-colors"
              >
                Talk to Our Team
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
