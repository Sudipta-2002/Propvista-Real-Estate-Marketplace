import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Briefcase,
  Building2,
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
import { useAuth } from '../context/AuthContext';
import { getRoleBadgeClass, getStatusBadgeClass } from '../utils/formatters';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  const isAdmin = user && ['Admin', 'Super Admin'].includes(user.role);

  const navLinkClass = ({ isActive }) =>
    `px-3.5 py-2 rounded-xl text-sm transition-all flex items-center gap-1.5 ${
      isActive
        ? 'bg-indigo-50 text-indigo-700 font-semibold ring-1 ring-indigo-200/80'
        : 'font-medium text-slate-600 hover:text-indigo-950 hover:bg-slate-100/80'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white/85 backdrop-blur-md border-b border-slate-200/90">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-[72px]">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-[#1E1B4B] flex items-center justify-center text-white shadow-sm group-hover:bg-indigo-600 transition-colors relative">
              <Building2 className="w-5 h-5" />
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 border-2 border-white absolute -top-1 -right-1" />
            </div>
            <div>
              <span className="font-heading text-xl font-extrabold tracking-tight text-[#1E1B4B]">
                Prop<span className="text-indigo-600">Vista</span>
              </span>
              <span className="hidden sm:block text-[10px] font-semibold uppercase tracking-widest text-slate-400 -mt-1">
                Luxury &amp; Verified Realty
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            <NavLink to="/" end className={navLinkClass}>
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
              <NavLink to="/dashboard" className={navLinkClass}>
                <LayoutDashboard className="w-4 h-4" />
                Dashboard
              </NavLink>
            )}
            {isAdmin && (
              <NavLink to="/admin" className={navLinkClass}>
                <ShieldCheck className="w-4 h-4 text-indigo-600" />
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
                  title="View & Edit Profile"
                  className="group flex items-center gap-2.5 bg-slate-50 hover:bg-indigo-50/70 border border-slate-200/80 hover:border-indigo-300 px-3 py-1.5 rounded-xl transition-all"
                >
                  {user.profilePicture ? (
                    <img
                      src={user.profilePicture}
                      alt={user.name}
                      className="w-8 h-8 rounded-full object-cover border border-indigo-200"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-[#1E1B4B] text-white font-bold text-xs flex items-center justify-center">
                      {user.name?.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="leading-tight">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs font-bold text-slate-900 group-hover:text-indigo-700">
                        {user.name}
                      </p>
                      <UserCircle className="w-4 h-4 text-indigo-600 group-hover:scale-110 transition-transform" />
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span
                        className={`text-[10px] font-semibold px-1.5 py-0.2 rounded border ${getRoleBadgeClass(
                          user.role
                        )}`}
                      >
                        {user.role}
                      </span>
                      {user.approvalStatus !== 'Approved' && (
                        <span
                          className={`text-[10px] font-semibold px-1.5 py-0.2 rounded border ${getStatusBadgeClass(
                            user.approvalStatus
                          )}`}
                        >
                          {user.approvalStatus}
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
                <button
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200/80 transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Logout
                </button>
              </>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm hover:shadow-md transition-all"
              >
                <LogIn className="w-4 h-4" />
                Login
              </Link>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="lg:hidden p-2 rounded-xl text-slate-700 hover:bg-slate-100 transition-colors"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-white border-t border-slate-200 px-4 py-4 space-y-1.5 shadow-xl">
          <NavLink to="/" end onClick={() => setMobileOpen(false)} className={navLinkClass}>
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
                <UserCircle className="w-4 h-4 text-indigo-600" />
                My Profile
              </NavLink>
            </>
          )}
          {isAdmin && (
            <NavLink to="/admin" onClick={() => setMobileOpen(false)} className={navLinkClass}>
              <ShieldCheck className="w-4 h-4" />
              Admin Panel
            </NavLink>
          )}
          <div className="pt-3 mt-2 border-t border-slate-100">
            {user ? (
              <div className="flex items-center justify-between">
                <Link
                  to="/profile"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2"
                >
                  <UserCircle className="w-5 h-5 text-indigo-600" />
                  <div>
                    <p className="text-sm font-bold text-slate-900">{user.name}</p>
                    <p className="text-xs text-slate-500">{user.role}</p>
                  </div>
                </Link>
                <button
                  onClick={handleLogout}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200"
                >
                  Logout
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="block w-full text-center py-2.5 rounded-xl bg-indigo-600 text-sm font-semibold text-white shadow-sm"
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
