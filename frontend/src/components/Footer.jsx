import { Link } from 'react-router-dom';
import { Building2, Clock, Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-gradient-to-r from-indigo-600 via-sky-600 to-emerald-600 text-white mt-12 shadow-inner">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Brand Summary */}
          <div className="space-y-4">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-sm border border-white/30 flex items-center justify-center text-white shadow-md">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xl font-extrabold text-white tracking-tight">
                  PropVista
                </span>
                <span className="block text-[10px] font-semibold uppercase tracking-widest text-indigo-100 -mt-1">
                  Real Estate Marketplace
                </span>
              </div>
            </Link>
            <p className="text-xs leading-relaxed text-indigo-50/90">
              India&apos;s trusted multi-role real estate marketplace connecting verified Homeowners,
              Independent Agents, Agencies, Channel Partners, and Builders directly with Buyers.
            </p>
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 backdrop-blur-sm border border-white/25 text-[11px] font-bold text-white">
              <ShieldCheck className="w-4 h-4 text-amber-300" />
              100% Admin-Verified Listings
            </div>
          </div>

          {/* Company Links */}
          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-200 mb-4">
              Company
            </h3>
            <ul className="space-y-2.5 text-sm font-medium text-white/90">
              <li>
                <Link to="/" className="hover:text-amber-200 transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-amber-200 transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/services" className="hover:text-amber-200 transition-colors">
                  Our Services
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-amber-200 transition-colors">
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>

          {/* Marketplace & Accounts */}
          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-200 mb-4">
              Marketplace &amp; Accounts
            </h3>
            <ul className="space-y-2.5 text-sm font-medium text-white/90">
              <li>
                <Link to="/" className="hover:text-amber-200 transition-colors">
                  Residential Flats &amp; Villas
                </Link>
              </li>
              <li>
                <Link to="/" className="hover:text-amber-200 transition-colors">
                  Commercial Offices &amp; Shops
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-amber-200 transition-colors">
                  Become a Seller / Partner
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-amber-200 transition-colors">
                  Member Sign In
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact Info */}
          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-200 mb-4">
              Reach Our Desk
            </h3>
            <ul className="space-y-3 text-xs font-medium text-white/90">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                <span>Sector V, Salt Lake Electronics Complex, Kolkata 700091</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-emerald-200 shrink-0" />
                <span>+91 98300 10000</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-sky-200 shrink-0" />
                <span>support@propvista.in</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-amber-200 shrink-0" />
                <span>Mon – Sat: 9:30 AM – 7:30 PM</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Legal Strip */}
        <div className="mt-10 pt-6 border-t border-white/20 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-indigo-100">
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
