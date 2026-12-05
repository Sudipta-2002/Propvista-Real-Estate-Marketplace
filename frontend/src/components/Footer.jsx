import { Link } from 'react-router-dom';
import { Clock, Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';
import logo from '../assets/logo.png';

export default function Footer() {
  const clearHomeScroll = () => {
    sessionStorage.removeItem('home_scroll_y');
    sessionStorage.removeItem('home_should_restore');
  };

  return (
    <footer className="bg-[#1E1B4B] text-white mt-16 border-t border-indigo-900/60">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand Summary */}
          <div className="space-y-4">
            <Link to="/" onClick={clearHomeScroll} className="inline-flex items-center gap-3">
              <img
                src={logo}
                alt="PropVista Logo"
                className="w-10 h-10 rounded-xl object-cover shadow-md bg-white border border-white/20"
              />
              <div>
                <span className="font-heading text-xl font-extrabold text-white tracking-tight">
                  Prop<span className="text-amber-400">Vista</span>
                </span>
                <span className="block text-[10px] font-semibold uppercase tracking-widest text-indigo-300 -mt-1">
                  Luxury &amp; Verified Realty
                </span>
              </div>
            </Link>
            <p className="text-xs leading-relaxed text-indigo-200/90">
              India&apos;s trusted multi-role PropTech marketplace connecting verified Homeowners,
              Independent Agents, Agencies, Channel Partners, and Builders directly with Buyers.
            </p>
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 border border-white/15 text-[11px] font-semibold text-emerald-300">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              100% Admin-Verified Listings
            </div>
          </div>

          {/* Company Links */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 mb-4">
              Company
            </h3>
            <ul className="space-y-2.5 text-sm font-medium text-indigo-100">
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
            <ul className="space-y-2.5 text-sm font-medium text-indigo-100">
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
            <ul className="space-y-3 text-xs font-medium text-indigo-100">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>Sector V, Salt Lake Electronics Complex, Kolkata 700091</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>+91 98300 10000</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-indigo-300 shrink-0" />
                <span>support@propvista.in</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-amber-300 shrink-0" />
                <span>Mon – Sat: 9:30 AM – 7:30 PM</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Legal Strip */}
        <div className="mt-10 pt-6 border-t border-white/15 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-indigo-200/80">
          <p>&copy; {new Date().getFullYear()} PropVista Real Estate Marketplace. All rights reserved.</p>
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
