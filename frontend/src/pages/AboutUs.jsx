import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Building2,
  CalendarCheck,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
} from 'lucide-react';
import { optimizeImageUrl } from '../utils/formatters';

const IMPACT_METRICS = [
  {
    id: 'rating',
    target: 4.9,
    decimals: 1,
    suffix: ' ★',
    label: 'Client Rating',
    sub: 'Visit-verified buyer reviews',
    icon: Star,
    iconBg: 'bg-amber-50 text-amber-500 border-amber-200',
  },
  {
    id: 'clients',
    target: 1250,
    decimals: 0,
    suffix: '+',
    label: 'Happy Clients',
    sub: 'Families & corporate tenants',
    icon: Users,
    iconBg: 'bg-teal-50 text-teal-700 border-teal-200',
  },
  {
    id: 'projects',
    target: 320,
    decimals: 0,
    suffix: '+',
    label: 'Verified Projects',
    sub: 'Residential, commercial & plots',
    icon: Building2,
    iconBg: 'bg-slate-100 text-slate-900 border-slate-200',
  },
  {
    id: 'partners',
    target: 85,
    decimals: 0,
    suffix: '+',
    label: 'Partner Agencies',
    sub: 'Certified builders & brokers',
    icon: Award,
    iconBg: 'bg-amber-50 text-amber-600 border-amber-200',
  },
];

const ECOSYSTEM_ROLES = [
  {
    title: 'Homeowners & Individual Agents',
    desc: 'Direct property owners and certified independent brokers listing verified homes, offices, and plots with zero guesswork.',
    color: 'bg-teal-50 border-teal-200 text-teal-800',
  },
  {
    title: 'Multi-Agent Real Estate Agencies',
    desc: 'Brokerage firms managing dedicated teams of sub-agents, assigning properties, leads, and client site tours seamlessly.',
    color: 'bg-slate-100 border-slate-300 text-slate-800',
  },
  {
    title: 'Builders & Channel Partners',
    desc: 'Premier developers and authorized distribution partners showcasing new launches and investment opportunities nationwide.',
    color: 'bg-amber-50 border-amber-200 text-amber-800',
  },
  {
    title: 'Verified Property Buyers',
    desc: 'Serious homebuyers and commercial tenants exploring curated listings, scheduling visits, and sharing visit-verified reviews.',
    color: 'bg-emerald-50 border-emerald-200 text-emerald-800',
  },
];

function AnimatedCounter({ target, decimals = 0, suffix = '', active = true }) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!active) return undefined;
    let rafId;
    const duration = 1100;
    const startTime = performance.now();

    const tick = (now) => {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - (1 - progress) ** 3;
      setValue(target * eased);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setValue(target);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [target, active]);

  const formatted =
    decimals > 0
      ? value.toFixed(decimals)
      : Math.round(value).toLocaleString('en-IN');

  return (
    <span>
      {formatted}
      {suffix}
    </span>
  );
}

export default function AboutUs() {
  const statsRef = useRef(null);
  const [statsVisible, setStatsVisible] = useState(false);

  useEffect(() => {
    const el = statsRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setStatsVisible(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setStatsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="bg-slate-50/80">
      {/* Midnight Slate Hero Banner */}
      <section className="bg-slate-950 text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(15,118,110,0.28),transparent_55%)] pointer-events-none" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 sm:pt-16 pb-20 sm:pb-24 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center relative z-10">
          <div className="lg:col-span-7 space-y-4 animate-slide-left">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900 border border-slate-700 text-xs font-bold uppercase tracking-wider text-amber-400">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              About PropVista
            </span>
            <h1 className="font-heading text-3xl sm:text-5xl font-extrabold leading-tight">
              Reimagining Trust &amp; Transparency in Real Estate
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
              PropVista is a modern multi-role real estate marketplace built to eliminate fake
              listings, missed inquiries, and scheduling chaos—bringing Buyers, Owners, Agents,
              Agencies, Channel Partners, and Builders onto one verified platform.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                to="/"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-teal-700 hover:bg-teal-600 text-white font-bold text-sm shadow-lg transition-colors"
              >
                Explore Properties
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 border border-slate-700 font-bold text-sm transition-colors"
              >
                Contact Our Team
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 relative animate-zoom-reveal animate-delay-100">
            <div className="group rounded-3xl overflow-hidden border-2 border-slate-700/80 shadow-2xl bg-slate-900">
              <img
                src={optimizeImageUrl('https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=800&fm=webp&q=75', 800)}
                alt="Luxury contemporary villa exterior"
                className="w-full h-64 sm:h-76 object-cover brightness-105 group-hover:scale-105 transition-transform duration-700"
              />
            </div>

            {/* Floating Live Rating Card */}
            <div className="hidden sm:flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-slate-950/90 backdrop-blur-md border border-slate-700 shadow-xl absolute -bottom-4 left-5 animate-float-slow">
              <div className="w-9 h-9 rounded-xl bg-amber-400/20 border border-amber-400/40 flex items-center justify-center text-amber-300">
                <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
              </div>
              <div>
                <p className="text-xs font-extrabold text-white">4.9 / 5.0 Client Rating</p>
                <p className="text-[11px] text-teal-300 font-semibold">1,250+ Verified Reviews</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Overlapping Animated Stats Strip (Rating, Clients, Projects, Partners) */}
      <section
        ref={statsRef}
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-10 sm:-mt-12 relative z-20"
      >
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          {IMPACT_METRICS.map((metric, idx) => {
            const Icon = metric.icon;
            return (
              <div
                key={metric.id}
                style={{ animationDelay: `${idx * 100}ms` }}
                className="animate-fade-up bg-white rounded-2xl border border-slate-200/90 shadow-lg p-4 sm:p-5 flex items-center gap-3.5 hover:-translate-y-1 transition-all duration-300"
              >
                <div
                  className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${metric.iconBg}`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="font-heading text-xl sm:text-2xl font-extrabold text-slate-900 leading-none">
                    <AnimatedCounter
                      target={metric.target}
                      decimals={metric.decimals}
                      suffix={metric.suffix}
                      active={statsVisible}
                    />
                  </p>
                  <p className="text-xs font-bold text-slate-800 mt-1 truncate">{metric.label}</p>
                  <p className="text-[11px] text-slate-500 truncate">{metric.sub}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Story & Animated Image Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 grid grid-cols-2 gap-4">
            <div className="group rounded-2xl overflow-hidden shadow-md border border-slate-200 animate-zoom-reveal animate-delay-100">
              <img
                src={optimizeImageUrl('https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=800&fm=webp&q=75', 800)}
                alt="Key handover and modern home"
                loading="lazy"
                className="h-56 sm:h-64 w-full object-cover group-hover:scale-105 transition-transform duration-700"
              />
            </div>
            <div className="group rounded-2xl overflow-hidden shadow-md border border-slate-200 mt-6 animate-zoom-reveal animate-delay-300">
              <img
                src={optimizeImageUrl('https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=800&fm=webp&q=75', 800)}
                alt="Modern commercial real estate office"
                loading="lazy"
                className="h-56 sm:h-64 w-full object-cover group-hover:scale-105 transition-transform duration-700"
              />
            </div>
          </div>

          <div className="lg:col-span-6 space-y-5 animate-slide-right">
            <span className="inline-block px-3 py-1 rounded-full bg-teal-50 text-teal-700 border border-teal-200 text-xs font-bold uppercase tracking-wider">
              Who We Are
            </span>
            <h2 className="font-heading text-2xl sm:text-4xl font-extrabold text-slate-900 leading-tight">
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm hover:border-teal-300 transition-colors">
                <ShieldCheck className="w-6 h-6 text-teal-700 mb-2" />
                <p className="text-sm font-extrabold text-slate-900">Verified Onboarding</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Admin approval before any listing goes live.
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm hover:border-amber-300 transition-colors">
                <CalendarCheck className="w-6 h-6 text-amber-600 mb-2" />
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
      <section className="bg-white border-t border-slate-200 py-14 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="text-center max-w-2xl mx-auto animate-fade-up">
            <span className="inline-block px-3 py-1 rounded-full bg-teal-50 text-teal-700 border border-teal-200 text-xs font-bold uppercase tracking-wider mb-2">
              Our Ecosystem
            </span>
            <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-900">
              Connecting All Roles Under One Roof
            </h2>
            <p className="text-sm text-slate-500 mt-2">
              Designed with strict role-based workflows so each participant sees the tools and data
              tailored to their responsibilities.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {ECOSYSTEM_ROLES.map((item, idx) => (
              <div
                key={item.title}
                style={{ animationDelay: `${idx * 90}ms` }}
                className="animate-fade-up p-6 rounded-2xl bg-slate-50/80 border border-slate-200 hover:shadow-md hover:-translate-y-1 transition-all space-y-3"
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

          {/* Midnight Slate Trust Banner */}
          <div className="rounded-3xl bg-slate-900 border border-slate-800 p-8 grid grid-cols-1 md:grid-cols-3 gap-6 items-center text-white">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-slate-800 border border-slate-700 text-teal-400 flex items-center justify-center shadow-sm shrink-0">
                <Building2 className="w-6 h-6" />
              </div>
              <div>
                <p className="text-lg font-extrabold text-white">Curated Inventory</p>
                <p className="text-xs text-slate-300">Residential, Commercial &amp; Plot listings</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-slate-800 border border-slate-700 text-amber-400 flex items-center justify-center shadow-sm shrink-0">
                <Users className="w-6 h-6" />
              </div>
              <div>
                <p className="text-lg font-extrabold text-white">Agency Collaboration</p>
                <p className="text-xs text-slate-300">Sub-agent lead &amp; listing assignments</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-slate-800 border border-slate-700 text-teal-300 flex items-center justify-center shadow-sm shrink-0">
                <Award className="w-6 h-6" />
              </div>
              <div>
                <p className="text-lg font-extrabold text-white">Visit-Backed Reviews</p>
                <p className="text-xs text-slate-300">Authentic ratings after completed tours</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
