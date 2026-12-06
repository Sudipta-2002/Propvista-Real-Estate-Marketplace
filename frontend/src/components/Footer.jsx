import { Link } from 'react-router-dom';
import {
  Clock,
  Facebook,
  Instagram,
  Linkedin,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Twitter,
  Youtube,
} from 'lucide-react';
import logo from '../assets/logo.webp';

const SOCIAL_LINKS = [
  {
    name: 'Facebook',
    href: 'https://facebook.com',
    icon: Facebook,
    hoverClass: 'hover:text-sky-400 hover:border-sky-400/50',
  },
  {
    name: 'Instagram',
    href: 'https://instagram.com',
    icon: Instagram,
    hoverClass: 'hover:text-pink-400 hover:border-pink-400/50',
  },
  {
    name: 'X (Twitter)',
    href: 'https://x.com',
    icon: Twitter,
    hoverClass: 'hover:text-amber-300 hover:border-amber-400/50',
  },
  {
    name: 'LinkedIn',
    href: 'https://linkedin.com',
    icon: Linkedin,
    hoverClass: 'hover:text-blue-400 hover:border-blue-400/50',
  },
  {
    name: 'YouTube',
    href: 'https://youtube.com',
    icon: Youtube,
    hoverClass: 'hover:text-rose-400 hover:border-rose-400/50',
  },
  {
    name: 'WhatsApp',
    href: 'https://wa.me/919830010000',
    icon: MessageCircle,
    hoverClass: 'hover:text-teal-400 hover:border-teal-400/50',
  },
];

export default function Footer() {
  const clearHomeScroll = () => {
    sessionStorage.removeItem('home_scroll_y');
    sessionStorage.removeItem('home_should_restore');
  };

  return (
    <footer className="bg-slate-950 text-white border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand Summary */}
          <div className="space-y-4">
            <Link to="/" onClick={clearHomeScroll} className="inline-flex items-center gap-3">
              <img
                src={logo}
                alt="PropVista Logo"
                className="w-10 h-10 rounded-xl object-cover shadow-md bg-white border border-slate-700"
              />
              <div>
                <span className="font-heading text-xl font-extrabold text-white tracking-tight">
                  Prop<span className="text-amber-400">Vista</span>
                </span>
                <span className="block text-[10px] font-semibold uppercase tracking-widest text-slate-400 -mt-1">
                  Luxury &amp; Verified Realty
                </span>
              </div>
            </Link>
            <p className="text-xs leading-relaxed text-slate-400">
              India&apos;s trusted multi-role PropTech marketplace connecting verified Homeowners,
              Independent Agents, Agencies, Channel Partners, and Builders directly with Buyers.
            </p>
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-[11px] font-semibold text-teal-300">
              <ShieldCheck className="w-4 h-4 text-teal-400" />
              100% Admin-Verified Listings
            </div>
          </div>

          {/* Company Links */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 mb-4">
              Company
            </h3>
            <ul className="space-y-2.5 text-sm font-medium text-slate-300">
              <li>
                <Link to="/" onClick={clearHomeScroll} className="hover:text-amber-300 transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-amber-300 transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/services" className="hover:text-amber-300 transition-colors">
                  Our Services
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-amber-300 transition-colors">
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>

          {/* Marketplace & Accounts */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 mb-4">
              Marketplace &amp; Accounts
            </h3>
            <ul className="space-y-2.5 text-sm font-medium text-slate-300">
              <li>
                <Link to="/" onClick={clearHomeScroll} className="hover:text-amber-300 transition-colors">
                  Residential Flats &amp; Villas
                </Link>
              </li>
              <li>
                <Link to="/" onClick={clearHomeScroll} className="hover:text-amber-300 transition-colors">
                  Commercial Offices &amp; Shops
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-amber-300 transition-colors">
                  Become a Seller / Partner
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-amber-300 transition-colors">
                  Member Sign In
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact Info */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 mb-4">
              Reach Our Desk
            </h3>
            <ul className="space-y-3 text-xs font-medium text-slate-300">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>Sector V, Salt Lake Electronics Complex, Kolkata 700091</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-teal-400 shrink-0" />
                <span>+91 98300 10000</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                <span>support@propvista.in</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-amber-300 shrink-0" />
                <span>Mon – Sat: 9:30 AM – 7:30 PM</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Legal & Social Strip */}
        <div className="mt-10 pt-6 border-t border-slate-800 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>&copy; {new Date().getFullYear()} PropVista Real Estate Marketplace. All rights reserved.</p>

          <div className="flex items-center gap-2.5" aria-label="Social Media Links">
            {SOCIAL_LINKS.map((item) => {
              const Icon = item.icon;
              return (
                <a
                  key={item.name}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={item.name}
                  title={item.name}
                  className={`w-9 h-9 rounded-full bg-slate-900 border border-slate-800 text-slate-300 flex items-center justify-center transition-all hover:scale-105 hover:bg-slate-800 ${item.hoverClass}`}
                >
                  <Icon className="w-4 h-4" />
                </a>
              );
            })}
          </div>

          <div className="flex items-center gap-5 font-semibold">
            <Link to="/about" className="hover:text-white transition-colors">
              Trust &amp; Safety
            </Link>
            <Link to="/services" className="hover:text-white transition-colors">
              Partner Program
            </Link>
            <Link to="/contact" className="hover:text-white transition-colors">
              Support Center
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
