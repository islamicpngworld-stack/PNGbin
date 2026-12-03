import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.tsx';
import { BrandLogo } from './BrandLogo.tsx';
import { AdSlot } from './AdSlot.tsx';

export const Navbar: React.FC = () => {
  const { isAdmin } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium transition-colors whitespace-nowrap shrink-0 pb-0.5 border-b-2 ${
      isActive
        ? 'text-blue-600 border-blue-600'
        : 'text-slate-600 border-transparent hover:text-slate-900 hover:border-slate-300'
    }`;

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <Link to="/" aria-label="PNGbin Home" className="shrink-0">
            <BrandLogo />
          </Link>

          {/* Zone 2: Concise single-line navigation links */}
          <nav className="hidden md:flex items-center gap-7" aria-label="Primary Navigation">
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/latest" className={navLinkClass}>
              Latest PNGs
            </NavLink>
            <NavLink to="/popular" className={navLinkClass}>
              Popular PNGs
            </NavLink>
            <NavLink to="/all" className={navLinkClass}>
              All PNGs
            </NavLink>
            <NavLink to="/vectors" className={navLinkClass}>
              CDR &amp; Vectors
            </NavLink>
            <NavLink to="/tools" className={navLinkClass}>
              Image Tools
            </NavLink>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center gap-3 shrink-0">
            <Link
              to={isAdmin ? '/admin' : '/all'}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 shadow-xs"
            >
              {isAdmin ? 'Admin Dashboard' : 'Explore PNGs'}
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              className="md:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2">
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Home
            </Link>
            <Link
              to="/latest"
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Latest PNGs
            </Link>
            <Link
              to="/popular"
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Popular PNGs
            </Link>
            <Link
              to="/all"
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              All PNGs
            </Link>
            <Link
              to="/vectors"
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              CDR &amp; Vectors
            </Link>
            <Link
              to="/tools"
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Image Tools
            </Link>
            <Link
              to="/contact"
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Contact Us
            </Link>
            <div className="pt-2 border-t border-slate-100">
              <Link
                to={isAdmin ? '/admin' : '/all'}
                onClick={() => setMobileOpen(false)}
                className="block w-full text-center px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 rounded-lg"
              >
                {isAdmin ? 'Admin Dashboard' : 'Explore PNGs'}
              </Link>
            </div>
          </div>
        )}
      </header>
      <AdSlot placement="header" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4" />
    </>
  );
};
