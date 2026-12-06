import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Building2,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Handshake,
  KeyRound,
  MessageSquare,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
  UserCheck,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { optimizeImageUrl } from '../utils/formatters';

const SERVICES = [
  {
    icon: Building2,
    title: 'Verified Property Discovery',
    desc: 'Search and filter approved flats, villas, commercial offices, retail shops, and clear-title plots by city, locality, budget range, and seller role.',
    accent: 'bg-teal-50 text-teal-700 border-teal-200',
  },
  {
    icon: ShieldCheck,
    title: 'Admin Seller & Listing Vetting',
    desc: 'Every seller account and newly submitted property passes through strict Admin and Super Admin moderation before going live to buyers.',
    accent: 'bg-slate-100 text-slate-900 border-slate-300',
  },
  {
    icon: CalendarCheck,
    title: 'Conflict-Free Site Visits',
    desc: 'Buyers book tours with preferred dates and time slots while automated double-booking protection guards every agent and property slot.',
    accent: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  {
    icon: ClipboardList,
    title: 'End-to-End Lead CRM Pipeline',
    desc: 'Every buyer inquiry flows straight into an interactive Kanban and table pipeline across New, Contacted, Visit Scheduled, Negotiation, and Closed.',
    accent: 'bg-teal-50 text-teal-700 border-teal-200',
  },
  {
    icon: MessageSquare,
    title: 'Real-Time Buyer-Seller Messaging',
    desc: 'Live two-way reply threads keep buyer budgets, questions, and owner responses synced instantaneously without page refreshes.',
    accent: 'bg-slate-100 text-slate-900 border-slate-300',
  },
  {
    icon: Users,
    title: 'Multi-Agent Agency Operations',
    desc: 'Agencies receive a unique Agency Code, onboard sub-agents with Agent IDs, and delegate listings and leads with full oversight.',
    accent: 'bg-amber-50 text-amber-700 border-amber-200',
  },
];

const PARTNER_PROGRAMS = [
  {
    badge: 'Homeowners & Brokers',
    title: 'Direct Owner & Agent Partner',
    icon: UserCheck,
    accent: 'border-teal-200 bg-teal-50 text-teal-800',
    highlights: [
      'List residential, commercial, or plot inventory with Cloudinary photo galleries',
      'Receive direct, verified buyer enquiries & site visit bookings',
      'Publish complete professional profile & RERA credentials on every listing',
    ],
  },
  {
    badge: 'Team Brokerage',
    title: 'Verified Agency Partner',
    icon: Users,
    accent: 'border-slate-300 bg-slate-100 text-slate-900',
    highlights: [
      'Issued an official Agency Code (AG-XXX-XXXX) for multi-agent identity',
      'Create, block, or manage sub-agents with unique Agent IDs',
      'Assign specific properties & buyer leads to team members in one click',
    ],
  },
  {
    badge: 'Co-Selling Network',
    title: 'Authorized Channel Partner',
    icon: Handshake,
    accent: 'border-amber-300 bg-amber-50 text-amber-900',
    highlights: [
      'Auto-assigned verified Partner Code (CP-PV-XXXX) upon Admin approval',
      'Promote live Builder projects with ?partner=CP-PV-XXXX referral links',
      'Automatic co-selling attribution on buyer leads & site visits',
    ],
  },
  {
    badge: 'Developers',
    title: 'Builder & Developer Desk',
    icon: Building2,
    accent: 'border-teal-200 bg-teal-50 text-teal-800',
    highlights: [
      'Showcase flagship towers & gated townships to high-intent buyers',
      'Enable authorized Channel Partners to co-sell your approved inventory',
      'Retain full visibility over direct and partner-referred buyer pipelines',
    ],
  },
];

const PARTNER_STEPS = [
  {
    step: '01',
    title: 'Choose Role & Register',
    desc: 'Sign up as an Owner, Agent, Agency, Channel Partner, or Builder with verified contact details.',
    icon: UserCheck,
  },
  {
    step: '02',
    title: 'Admin Approval & Code',
    desc: 'Once vetted, receive your Agency Code or unique CP-PV-XXXX Partner Code automatically.',
    icon: KeyRound,
  },
  {
    step: '03',
    title: 'Publish or Co-Sell',
    desc: 'Upload property galleries or copy one-click Channel Partner referral links to share with buyers.',
    icon: Share2,
  },
  {
    step: '04',
    title: 'Track Live Conversions',
    desc: 'Manage real-time buyer enquiries, Kanban stages, and conflict-free site tours from your Dashboard.',
    icon: Award,
  },
];

export default function Services() {
  const { user } = useAuth();

  return (
    <div className="bg-slate-50/80">
      {/* Midnight Slate Animated Hero */}
      <section className="bg-slate-950 text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(15,118,110,0.3),transparent_55%)] pointer-events-none" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-18 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center relative z-10">
          <div className="lg:col-span-7 space-y-4 animate-slide-left">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-slate-900 border border-slate-700 text-xs font-bold uppercase tracking-wider text-amber-400">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              Our Services &amp; Partner Programs
            </span>
            <h1 className="font-heading text-3xl sm:text-5xl font-extrabold leading-tight">
              Complete Real Estate Workflows From Discovery to Closing
            </h1>
            <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
              Whether you are buying your dream residence, managing an agency team, or co-selling
              flagship builder projects as an Authorized Channel Partner, PropVista equips every
              partner with real-time tools.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                to="/"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-teal-700 hover:bg-teal-600 text-white font-bold text-sm shadow-lg transition-colors"
              >
                Explore Listings
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to={user ? '/dashboard' : '/register'}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 border border-slate-700 font-bold text-sm transition-colors"
              >
                {user ? 'Open Partner Dashboard' : 'Join Partner Program'}
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 relative animate-zoom-reveal animate-delay-100">
            <div className="group rounded-3xl overflow-hidden border-2 border-slate-700/80 shadow-2xl bg-slate-900">
              <img
                src={optimizeImageUrl('https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=800&fm=webp&q=75', 800)}
                alt="PropVista architectural residential towers"
                className="w-full h-64 sm:h-72 object-cover brightness-105 group-hover:scale-105 transition-transform duration-700"
              />
            </div>

            <div className="hidden sm:flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-slate-950/90 backdrop-blur-md border border-slate-700 shadow-xl absolute -bottom-4 left-5 animate-float-slow">
              <div className="w-9 h-9 rounded-xl bg-teal-500/20 border border-teal-400/40 flex items-center justify-center text-teal-300">
                <Handshake className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-extrabold text-white">Verified Partner Network</p>
                <p className="text-[11px] text-amber-300 font-semibold">
                  CP-PV Referral &amp; Agency Team CRM
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Services Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-14">
        <div>
          <div className="max-w-2xl mb-8 animate-fade-up">
            <span className="inline-block px-3 py-1 rounded-full bg-teal-50 text-teal-700 border border-teal-200 text-xs font-bold uppercase tracking-wider mb-2">
              Platform Capabilities
            </span>
            <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-900">
              Purpose-Built Services for Buyers &amp; Sellers
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {SERVICES.map((srv, idx) => {
              const Icon = srv.icon;
              return (
                <div
                  key={srv.title}
                  style={{ animationDelay: `${idx * 80}ms` }}
                  className="animate-fade-up bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 space-y-4"
                >
                  <div
                    className={`w-12 h-12 rounded-2xl border flex items-center justify-center ${srv.accent}`}
                  >
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="font-heading text-lg font-extrabold text-slate-900">
                    {srv.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{srv.desc}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Dedicated Partner Programs Section */}
        <div className="space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 animate-fade-up">
            <div>
              <span className="inline-block px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold uppercase tracking-wider mb-2">
                Partner Program
              </span>
              <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-900">
                Grow Your Real Estate Business With PropVista
              </h2>
              <p className="text-sm text-slate-500 mt-1 max-w-2xl">
                Choose the partnership track tailored to your business model—from solo owners to
                multi-city builders and co-selling Channel Partners.
              </p>
            </div>
            <Link
              to={user ? '/dashboard' : '/register'}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-amber-300 text-xs sm:text-sm font-bold shadow-sm transition-colors self-start sm:self-auto shrink-0"
            >
              <span>{user ? 'Manage Workspace' : 'Apply as Partner'}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {PARTNER_PROGRAMS.map((prog, idx) => {
              const Icon = prog.icon;
              return (
                <div
                  key={prog.title}
                  style={{ animationDelay: `${idx * 100}ms` }}
                  className="animate-fade-up bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-7 shadow-sm hover:shadow-xl hover:border-teal-300 transition-all duration-300 flex flex-col justify-between space-y-5"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${prog.accent}`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        {prog.badge}
                      </span>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Verified Track
                      </span>
                    </div>

                    <h3 className="font-heading text-xl font-extrabold text-slate-900">
                      {prog.title}
                    </h3>

                    <ul className="space-y-2.5">
                      {prog.highlights.map((point) => (
                        <li
                          key={point}
                          className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-600 leading-relaxed"
                        >
                          <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500">
                      Admin-vetted onboarding
                    </span>
                    <Link
                      to={user ? '/dashboard' : '/register'}
                      className="inline-flex items-center gap-1 text-xs font-bold text-teal-700 hover:text-teal-800"
                    >
                      Get Started
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* How Partnership Works Timeline */}
        <div className="rounded-3xl bg-slate-950 text-white p-6 sm:p-10 border border-slate-800 shadow-xl space-y-8 animate-fade-up">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="inline-block px-3 py-1 rounded-full bg-slate-900 border border-slate-700 text-[11px] font-bold uppercase tracking-wider text-amber-400 mb-2">
                Partner Onboarding Flow
              </span>
              <h2 className="font-heading text-2xl sm:text-3xl font-extrabold">
                Start Listing or Co-Selling in 4 Simple Steps
              </h2>
            </div>
            <Link
              to="/contact"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-300 hover:text-teal-200 whitespace-nowrap"
            >
              Need enterprise onboarding? Contact Desk
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {PARTNER_STEPS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  style={{ animationDelay: `${idx * 100}ms` }}
                  className="animate-fade-up rounded-2xl bg-slate-900/90 border border-slate-800 p-5 space-y-3 hover:border-teal-600/60 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-extrabold px-2.5 py-1 rounded-lg bg-amber-400/15 text-amber-300 border border-amber-400/30">
                      STEP {item.step}
                    </span>
                    <Icon className="w-5 h-5 text-teal-400" />
                  </div>
                  <h3 className="font-heading text-base font-extrabold text-white">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-300 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Animated Verified Reviews Highlight Card */}
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-center animate-fade-up">
          <div className="lg:col-span-5 h-64 lg:h-full overflow-hidden group bg-slate-900 animate-zoom-reveal">
            <img
              src={optimizeImageUrl('https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=800&fm=webp&q=75', 800)}
              alt="Luxury villa property"
              loading="lazy"
              className="w-full h-full object-cover brightness-105 group-hover:scale-105 transition-transform duration-700"
            />
          </div>
          <div className="lg:col-span-7 p-6 sm:p-8 space-y-4 animate-slide-right">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
              Visit-Verified Trust
            </div>
            <h3 className="font-heading text-2xl font-extrabold text-slate-900">
              Authentic Reviews Only After Completed Tours
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Unlike open forums, PropVista unlocks property ratings and reviews strictly for
              buyers who have completed a verified site visit—giving future buyers trustworthy
              insights and rewarding great sellers and partners.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-bold transition-colors"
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
