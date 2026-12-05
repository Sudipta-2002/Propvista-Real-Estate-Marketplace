import { Link } from 'react-router-dom';
import { Building2, Clock, Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-white border-t border-slate-200 mt-12">
      <div className="h-1.5 w-full hero-gradient" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Brand Summary */}
          <div className="space-y-4">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl hero-gradient flex items-center justify-center text-white shadow-md">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xl font-extrabold bg-gradient-to-r from-indigo-600 via-sky-600 to-emerald-600 bg-clip-text text-transparent">
                  PropVista
                </span>
                <span className="block text-[10px] font-semibold uppercase tracking-widest text-slate-400 -mt-1">
                  Real Estate Marketplace
                </span>
              </div>
            </Link>
            <p className="text-xs leading-relaxed text-slate-600">
              India&apos;s trusted multi-role real estate marketplace connecting verified Homeowners,
              Independent Agents, Agencies, Channel Partners, and Builders directly with Buyers.
            </p>
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] font-bold text-emerald-800">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              100% Admin-Verified Listings
            </div>
          </div>

          {/* Company Links */}
          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 mb-4">
              Company
            </h3>
            <ul className="space-y-2.5 text-sm font-medium text-slate-600">
              <li>
                <Link to="/" className="hover:text-indigo-600 transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-indigo-600 transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/services" className="hover:text-indigo-600 transition-colors">
                  Our Services
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-indigo-600 transition-colors">
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>

          {/* Marketplace & Accounts */}
          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 mb-4">
              Marketplace &amp; Accounts
            </h3>
            <ul className="space-y-2.5 text-sm font-medium text-slate-600">
              <li>
                <Link to="/" className="hover:text-indigo-600 transition-colors">
                  Residential Flats &amp; Villas
                </Link>
              </li>
              <li>
                <Link to="/" className="hover:text-indigo-600 transition-colors">
                  Commercial Offices &amp; Shops
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-indigo-600 transition-colors">
                  Become a Seller / Partner
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-indigo-600 transition-colors">
                  Member Sign In
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact Info */}
          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 mb-4">
              Reach Our Desk
            </h3>
            <ul className="space-y-3 text-xs font-medium text-slate-600">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                <span>Sector V, Salt Lake Electronics Complex, Kolkata 700091</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>+91 98300 10000</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-indigo-600 shrink-0" />
                <span>support@propvista.in</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-amber-500 shrink-0" />
                <span>Mon – Sat: 9:30 AM – 7:30 PM</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Legal Strip */}
        <div className="mt-10 pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p>&copy; {new Date().getFullYear()} PropVista Real Estate Marketplace. All rights reserved.</p>
          <div className="flex items-center gap-5 font-semibold">
            <Link to="/about" className="hover:text-indigo-600">
              Trust &amp; Safety
            </Link>
            <Link to="/services" className="hover:text-indigo-600">
              Partner Program
            </Link>
            <Link to="/contact" className="hover:text-indigo-600">
              Support Center
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
