import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Briefcase,
  ChevronDown,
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
import logo from '../assets/logo.webp';
import { useAuth } from '../context/AuthContext';
import { getUserRoleLabel, optimizeImageUrl } from '../utils/formatters';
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
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target)) {
        setProfileMenuOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setProfileMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const handleLogout = () => {
    logout();
    setProfileMenuOpen(false);
    setMobileOpen(false);
    navigate('/');
  };

  const clearHomeScroll = () => {
    sessionStorage.removeItem('home_scroll_y');
    sessionStorage.removeItem('home_should_restore');
  };

  const isAdmin = user && ['Admin', 'Super Admin'].includes(user.role);

  const navLinkClass = ({ isActive }) =>
    `whitespace-nowrap shrink-0 px-3 xl:px-3.5 py-2 rounded-xl text-sm transition-all flex items-center gap-1.5 ${
      isActive
        ? 'bg-slate-800/90 text-amber-400 font-semibold ring-1 ring-amber-400/35 shadow-sm'
        : 'font-medium text-slate-300 hover:text-amber-300 hover:bg-slate-900'
    }`;

  return (
    <header className="sticky top-0 z-50 bg-slate-950 border-b border-slate-800 shadow-lg text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4 h-[72px]">
          {/* Logo */}
          <Link to="/" onClick={clearHomeScroll} className="flex items-center gap-3 group shrink-0">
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

          {/* Desktop Navigation (Shifted right next to Profile/Actions so Admin Panel fits cleanly) */}
          <nav className="hidden lg:flex items-center gap-1.5 ml-auto mr-2 xl:mr-4">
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

          {/* User Actions & Mobile Toggle */}
          <div className="flex items-center gap-2.5 shrink-0">
            {user ? (
              <div className="relative" ref={profileMenuRef}>
                <button
                  type="button"
                  onClick={() => setProfileMenuOpen((prev) => !prev)}
                  onMouseEnter={() => {
                    prefetchDashboardBundle(api, user);
                    if (isAdmin) prefetchAdminBundle(api, user);
                  }}
                  aria-expanded={profileMenuOpen}
                  aria-label="Account menu"
                  title={`${user.name} (${getUserRoleLabel(user)})`}
                  className="relative inline-flex items-center gap-1.5 pl-1 pr-2.5 py-1 rounded-full bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-amber-400/50 text-white transition-all shadow-sm"
                >
                  <span className="relative w-8 h-8 rounded-full bg-slate-800 overflow-hidden flex items-center justify-center shrink-0 border border-slate-700">
                    {user.profilePicture ? (
                      <img
                        src={optimizeImageUrl(user.profilePicture, 200)}
                        alt="Profile"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <UserCircle className="w-5 h-5 text-amber-400" />
                    )}
                  </span>
                  {user.approvalStatus !== 'Approved' && (
                    <span
                      title={`Status: ${user.approvalStatus}`}
                      className="w-2.5 h-2.5 rounded-full bg-amber-400 border-2 border-slate-950 absolute top-0.5 left-7"
                    />
                  )}
                  <ChevronDown
                    className={`w-4 h-4 text-slate-300 transition-transform duration-200 ${
                      profileMenuOpen ? 'rotate-180 text-amber-400' : ''
                    }`}
                  />
                </button>

                {profileMenuOpen && (
                  <div className="absolute right-0 mt-2.5 w-60 rounded-2xl bg-slate-950 border border-slate-800 shadow-2xl p-2 z-50 text-white">
                    <div className="px-3 py-2.5 border-b border-slate-800 mb-1.5">
                      <p className="text-xs font-bold text-white truncate">{user.name}</p>
                      <p className="text-[11px] font-medium text-amber-400 truncate mt-0.5">
                        {getUserRoleLabel(user)}
                      </p>
                    </div>

                    <Link
                      to="/dashboard"
                      onMouseEnter={() => prefetchDashboardBundle(api, user)}
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center gap-2.5 w-full px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-200 hover:bg-slate-900 hover:text-amber-300 transition-colors"
                    >
                      <LayoutDashboard className="w-4 h-4 text-teal-400" />
                      Dashboard
                    </Link>

                    <Link
                      to="/profile"
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center gap-2.5 w-full px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-200 hover:bg-slate-900 hover:text-amber-300 transition-colors"
                    >
                      <UserCircle className="w-4 h-4 text-amber-400" />
                      My Profile
                    </Link>

                    {isAdmin && (
                      <Link
                        to="/admin"
                        onMouseEnter={() => prefetchAdminBundle(api, user)}
                        onClick={() => setProfileMenuOpen(false)}
                        className="flex items-center gap-2.5 w-full px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-200 hover:bg-slate-900 hover:text-amber-300 transition-colors"
                      >
                        <ShieldCheck className="w-4 h-4 text-amber-400" />
                        Admin Panel
                      </Link>
                    )}

                    <div className="mt-1.5 pt-1.5 border-t border-slate-800">
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex items-center gap-2.5 w-full px-3 py-2.5 rounded-xl text-xs font-semibold text-rose-300 hover:bg-rose-500/20 hover:text-rose-200 transition-colors text-left"
                      >
                        <LogOut className="w-4 h-4" />
                        Logout
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <Link
                to="/login"
                className="hidden md:inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 shadow-md hover:shadow-lg transition-all"
              >
                <LogIn className="w-4 h-4" />
                Login
              </Link>
            )}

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
                      src={optimizeImageUrl(user.profilePicture, 200)}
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
