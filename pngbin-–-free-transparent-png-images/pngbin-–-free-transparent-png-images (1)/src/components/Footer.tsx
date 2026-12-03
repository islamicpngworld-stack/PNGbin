import React from 'react';
import { Link } from 'react-router-dom';
import { BrandLogo } from './BrandLogo.tsx';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-slate-900 text-slate-300 border-t border-slate-800 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-5 space-y-4">
            <Link to="/" aria-label="PNGbin">
              <BrandLogo light />
            </Link>
            <p className="text-sm text-slate-400 leading-relaxed max-w-sm">
              Free Transparent PNG Images for Everyone. Trusted worldwide with over 1,000,000+ downloads of crisp, lossless transparent PNG graphics.
            </p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="font-display text-sm font-semibold text-white">Explore PNGs</h3>
            <ul className="space-y-2 text-sm text-slate-400">
              <li>
                <Link to="/all" className="hover:text-white transition-colors">
                  All PNG Images
                </Link>
              </li>
              <li>
                <Link to="/latest" className="hover:text-white transition-colors">
                  Latest PNGs
                </Link>
              </li>
              <li>
                <Link to="/popular" className="hover:text-white transition-colors">
                  Popular PNGs
                </Link>
              </li>
              <li>
                <Link to="/search" className="hover:text-white transition-colors">
                  Search PNGs
                </Link>
              </li>
              <li>
                <Link to="/vectors" className="hover:text-white transition-colors">
                  CDR &amp; Vector Files
                </Link>
              </li>
              <li>
                <Link to="/tools" className="hover:text-white transition-colors">
                  Free Image Tools
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3">
            <h3 className="font-display text-sm font-semibold text-white">Legal &amp; Policies</h3>
            <ul className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm text-slate-400">
              <li>
                <Link to="/about" className="hover:text-white transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-white transition-colors">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link to="/privacy-policy" className="hover:text-white transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="hover:text-white transition-colors">
                  Terms and Conditions
                </Link>
              </li>
              <li>
                <Link to="/dmca" className="hover:text-white transition-colors">
                  DMCA Policy
                </Link>
              </li>
              <li>
                <Link to="/disclaimer" className="hover:text-white transition-colors">
                  Disclaimer
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} PNGbin.com — All rights reserved.</p>
          <p>Free Transparent PNG Images for Everyone</p>
        </div>
      </div>
    </footer>
  );
};
