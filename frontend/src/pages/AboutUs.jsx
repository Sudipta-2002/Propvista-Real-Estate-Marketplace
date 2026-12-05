import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Building2,
  CalendarCheck,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';

const ECOSYSTEM_ROLES = [
  {
    title: 'Homeowners & Individual Agents',
    desc: 'Direct property owners and certified independent brokers listing verified homes, offices, and plots with zero guesswork.',
    color: 'bg-emerald-50 border-emerald-200 text-emerald-800',
  },
  {
    title: 'Multi-Agent Real Estate Agencies',
    desc: 'Brokerage firms managing dedicated teams of sub-agents, assigning properties, leads, and client site tours seamlessly.',
    color: 'bg-sky-50 border-sky-200 text-sky-800',
  },
  {
    title: 'Builders & Channel Partners',
    desc: 'Premier developers and authorized distribution partners showcasing new launches and investment opportunities nationwide.',
    color: 'bg-amber-50 border-amber-200 text-amber-800',
  },
  {
    title: 'Verified Property Buyers',
    desc: 'Serious homebuyers and commercial tenants exploring curated listings, scheduling visits, and sharing visit-verified reviews.',
    color: 'bg-indigo-50 border-indigo-200 text-indigo-800',
  },
];

export default function AboutUs() {
  return (
    <div className="bg-slate-50">
      {/* Hero Banner */}
      <section className="hero-gradient text-white relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-sm text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              About PropVista
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold leading-tight">
              Reimagining Trust &amp; Transparency in Real Estate
            </h1>
            <p className="text-base sm:text-lg text-indigo-50 leading-relaxed max-w-2xl">
              PropVista is a modern multi-role real estate marketplace built to eliminate fake
              listings, missed inquiries, and scheduling chaos—bringing Buyers, Owners, Agents,
              Agencies, Channel Partners, and Builders onto one verified platform.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                to="/"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white text-indigo-700 font-bold text-sm shadow-lg hover:bg-indigo-50 transition-colors"
              >
                Explore Properties
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/30 font-bold text-sm transition-colors"
              >
                Contact Our Team
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-3xl overflow-hidden border-4 border-white/30 shadow-2xl">
              <img
                src="https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1000&q=80"
                alt="Luxury contemporary villa exterior"
                className="w-full h-72 sm:h-80 object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Story & Image Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 grid grid-cols-2 gap-4">
            <img
              src="https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=800&q=80"
              alt="Key handover and modern home"
              className="rounded-2xl h-64 w-full object-cover shadow-md border border-slate-200"
            />
            <img
              src="https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=800&q=80"
              alt="Modern commercial real estate office"
              className="rounded-2xl h-64 w-full object-cover shadow-md border border-slate-200 mt-6"
            />
          </div>

          <div className="lg:col-span-6 space-y-5">
            <span className="inline-block px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold uppercase tracking-wider">
              Who We Are
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 leading-tight">
              Built for Every Stakeholder in the Property Journey
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Traditional property portals treat every seller the same and flood buyers with
              unverified leads. At PropVista, every seller account and property listing passes
              through an Admin verification gate before going live on our marketplace.
            </p>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              From an individual homeowner listing a flat to a multi-city brokerage managing dozens
              of sub-agents, our platform delivers structured lead pipelines, conflict-free site
              visit booking, and genuine reviews backed by completed property tours.
            </p>

            <div className="grid grid-cols-2 gap-4 pt-2">
              <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
                <ShieldCheck className="w-6 h-6 text-emerald-600 mb-2" />
                <p className="text-sm font-extrabold text-slate-900">Verified Onboarding</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Admin approval before any listing goes live.
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
                <CalendarCheck className="w-6 h-6 text-indigo-600 mb-2" />
                <p className="text-sm font-extrabold text-slate-900">Zero Double-Booking</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Automated slot conflict prevention for tours.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="bg-white border-y border-slate-200 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="text-center max-w-2xl mx-auto">
            <span className="inline-block px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold uppercase tracking-wider mb-2">
              Our Ecosystem
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              Connecting All Roles Under One Roof
            </h2>
            <p className="text-sm text-slate-500 mt-2">
              Designed with strict role-based workflows so each participant sees the tools and data
              tailored to their responsibilities.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {ECOSYSTEM_ROLES.map((item) => (
              <div
                key={item.title}
                className="p-6 rounded-2xl bg-slate-50/70 border border-slate-200 hover:shadow-md transition-all space-y-3"
              >
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold border ${item.color}`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Verified Role
                </span>
                <h3 className="text-base font-extrabold text-slate-900">{item.title}</h3>
                <p className="text-xs leading-relaxed text-slate-600">{item.desc}</p>
              </div>
            ))}
          </div>

          {/* Trust Banner */}
          <div className="rounded-3xl bg-gradient-to-r from-indigo-50 via-sky-50 to-emerald-50 border border-indigo-100 p-8 grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-white text-indigo-600 flex items-center justify-center shadow-sm shrink-0">
                <Building2 className="w-6 h-6" />
              </div>
              <div>
                <p className="text-lg font-extrabold text-slate-900">Curated Inventory</p>
                <p className="text-xs text-slate-600">Residential, Commercial &amp; Plot listings</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-white text-emerald-600 flex items-center justify-center shadow-sm shrink-0">
                <Users className="w-6 h-6" />
              </div>
              <div>
                <p className="text-lg font-extrabold text-slate-900">Agency Collaboration</p>
                <p className="text-xs text-slate-600">Sub-agent lead &amp; listing assignments</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-white text-amber-600 flex items-center justify-center shadow-sm shrink-0">
                <Award className="w-6 h-6" />
              </div>
              <div>
                <p className="text-lg font-extrabold text-slate-900">Visit-Backed Reviews</p>
                <p className="text-xs text-slate-600">Authentic ratings after completed tours</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
