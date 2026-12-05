import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Briefcase,
  Home as HomeIcon,
  Info,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  PhoneCall,
  ShieldCheck,
  UserCircle,
  X,
} from 'lucide-react';
import logo from '../assets/logo.png';
import { useAuth } from '../context/AuthContext';
import { getUserRoleLabel } from '../utils/formatters';
import api from '../api/axios';
import {
  prefetchAdminBundle,
  prefetchDashboardBundle,
  prefetchHomeProperties,
} from '../utils/dataCache';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  const clearHomeScroll = () => {
    sessionStorage.removeItem('home_scroll_y');
    sessionStorage.removeItem('home_should_restore');
  };

  const isAdmin = user && ['Admin', 'Super Admin'].includes(user.role);

  const navLinkClass = ({ isActive }) =>
    `px-3.5 py-2 rounded-xl text-sm transition-all flex items-center gap-1.5 ${
      isActive
        ? 'bg-slate-800/90 text-amber-400 font-semibold ring-1 ring-amber-400/35 shadow-sm'
        : 'font-medium text-slate-300 hover:text-amber-300 hover:bg-slate-900'
    }`;

  return (
    <header className="sticky top-0 z-50 bg-slate-950 border-b border-slate-800 shadow-lg text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-[72px]">
          {/* Logo */}
          <Link to="/" onClick={clearHomeScroll} className="flex items-center gap-3 group">
            <img
              src={logo}
              alt="PropVista Logo"
              className="w-10 h-10 rounded-xl object-cover shadow-md border border-slate-700 bg-white group-hover:scale-105 transition-transform"
            />
            <div>
              <span className="font-heading text-xl font-extrabold tracking-tight text-white">
                Prop<span className="text-amber-400">Vista</span>
              </span>
              <span className="hidden sm:block text-[10px] font-semibold uppercase tracking-widest text-slate-400 -mt-1">
                Luxury &amp; Verified Realty
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            <NavLink
              to="/"
              end
              onClick={clearHomeScroll}
              onMouseEnter={() => prefetchHomeProperties(api)}
              className={navLinkClass}
            >
              <HomeIcon className="w-4 h-4" />
              Home
            </NavLink>
            <NavLink to="/about" className={navLinkClass}>
              <Info className="w-4 h-4" />
              About Us
            </NavLink>
            <NavLink to="/services" className={navLinkClass}>
              <Briefcase className="w-4 h-4" />
              Services
            </NavLink>
            <NavLink to="/contact" className={navLinkClass}>
              <PhoneCall className="w-4 h-4" />
              Contact Us
            </NavLink>
            {user && (
              <NavLink
                to="/dashboard"
                onMouseEnter={() => prefetchDashboardBundle(api, user)}
                className={navLinkClass}
              >
                <LayoutDashboard className="w-4 h-4" />
                Dashboard
              </NavLink>
            )}
            {isAdmin && (
              <NavLink
                to="/admin"
                onMouseEnter={() => prefetchAdminBundle(api, user)}
                className={navLinkClass}
              >
                <ShieldCheck className="w-4 h-4 text-amber-400" />
                Admin Panel
              </NavLink>
            )}
          </nav>

          {/* User Actions */}
          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <>
                <Link
                  to="/profile"
                  title={`${user.name} (${getUserRoleLabel(user)}) — View Profile`}
                  aria-label="View Profile"
                  className="relative w-10 h-10 rounded-full bg-slate-800 hover:bg-slate-700 border border-slate-700 flex items-center justify-center text-white transition-all hover:scale-105 shadow-sm"
                >
                  {user.profilePicture ? (
                    <img
                      src={user.profilePicture}
                      alt="Profile"
                      className="w-full h-full rounded-full object-cover"
                    />
                  ) : (
                    <UserCircle className="w-6 h-6 text-amber-400" />
                  )}
                  {user.approvalStatus !== 'Approved' && (
                    <span
                      title={`Status: ${user.approvalStatus}`}
                      className="w-2.5 h-2.5 rounded-full bg-amber-400 border-2 border-slate-950 absolute -top-0.5 -right-0.5"
                    />
                  )}
                </Link>
                <button
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-rose-200 bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/30 transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Logout
                </button>
              </>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 shadow-md hover:shadow-lg transition-all"
              >
                <LogIn className="w-4 h-4" />
                Login
              </Link>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="lg:hidden p-2 rounded-xl text-slate-200 hover:bg-slate-800 transition-colors"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-slate-950 border-t border-slate-800 px-4 py-4 space-y-1.5 shadow-xl">
          <NavLink
            to="/"
            end
            onClick={() => {
              clearHomeScroll();
              setMobileOpen(false);
            }}
            className={navLinkClass}
          >
            <HomeIcon className="w-4 h-4" />
            Home
          </NavLink>
          <NavLink to="/about" onClick={() => setMobileOpen(false)} className={navLinkClass}>
            <Info className="w-4 h-4" />
            About Us
          </NavLink>
          <NavLink to="/services" onClick={() => setMobileOpen(false)} className={navLinkClass}>
            <Briefcase className="w-4 h-4" />
            Services
          </NavLink>
          <NavLink to="/contact" onClick={() => setMobileOpen(false)} className={navLinkClass}>
            <PhoneCall className="w-4 h-4" />
            Contact Us
          </NavLink>
          {user && (
            <>
              <NavLink to="/dashboard" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                <LayoutDashboard className="w-4 h-4" />
                Dashboard
              </NavLink>
              <NavLink to="/profile" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                <UserCircle className="w-4 h-4 text-amber-400" />
                My Profile
              </NavLink>
            </>
          )}
          {isAdmin && (
            <NavLink to="/admin" onClick={() => setMobileOpen(false)} className={navLinkClass}>
              <ShieldCheck className="w-4 h-4 text-amber-400" />
              Admin Panel
            </NavLink>
          )}
          <div className="pt-3 mt-2 border-t border-slate-800">
            {user ? (
              <div className="flex items-center justify-between">
                <Link
                  to="/profile"
                  onClick={() => setMobileOpen(false)}
                  aria-label="View Profile"
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold border border-slate-700"
                >
                  {user.profilePicture ? (
                    <img
                      src={user.profilePicture}
                      alt="Profile"
                      className="w-6 h-6 rounded-full object-cover"
                    />
                  ) : (
                    <UserCircle className="w-5 h-5 text-amber-400" />
                  )}
                  Profile
                </Link>
                <button
                  onClick={handleLogout}
                  className="px-3 py-2 rounded-xl text-xs font-semibold text-rose-200 bg-rose-500/20 border border-rose-400/30"
                >
                  Logout
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="block w-full text-center py-2.5 rounded-xl bg-amber-400 text-sm font-bold text-slate-950 shadow-sm"
              >
                Login
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
