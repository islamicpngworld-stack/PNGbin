import React, { useState } from 'react';
import { Link, NavLink, Navigate } from 'react-router-dom';
import {
  BarChart3,
  ExternalLink,
  FileCode2,
  FolderKanban,
  Images,
  LogOut,
  Menu,
  Settings,
  UploadCloud,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.tsx';
import { BrandLogo } from './BrandLogo.tsx';
import { SeoHead } from './SeoHead.tsx';

interface AdminLayoutProps {
  title: string;
  children: React.ReactNode;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({ title, children }) => {
  const { isAdmin, isSuperAdmin, adminProfile, loading, needsEmailVerification, user, signOut, resendVerificationEmail } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [resent, setResent] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-sm text-slate-600">Verifying admin session...</div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/" replace />;
  }

  if (needsEmailVerification) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <SeoHead title="Verify Email – PNGbin Admin" description="Email verification required." noIndex />
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 space-y-4">
          <h1 className="font-display text-xl font-bold text-slate-900">Verify Your Admin Email</h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Your account (<span className="font-medium text-slate-900">{user.email}</span>) requires a verified email address before accessing the PNGbin Admin Dashboard.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={async () => {
                await resendVerificationEmail();
                setResent(true);
              }}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
            >
              {resent ? 'Verification Email Sent' : 'Resend Verification Email'}
            </button>
            <button
              type="button"
              onClick={() => void signOut()}
              className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <SeoHead title="Access Restricted – PNGbin Admin" description="Admin permissions required." noIndex />
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 space-y-4">
          <h1 className="font-display text-xl font-bold text-slate-900">Admin Permission Required</h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Signed in as <span className="font-medium text-slate-900">{user.email}</span>, which does not currently have an active Super Admin or Editor role on PNGbin.com.
          </p>
          <div className="text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg p-3 text-slate-700 break-all">
            UID: {user.uid}
          </div>
          <div className="flex items-center gap-3 pt-2">
            <Link
              to="/"
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800"
            >
              Return to Storefront
            </Link>
            <button
              type="button"
              onClick={() => void signOut()}
              className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
      isActive
        ? 'bg-blue-600 text-white'
        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
    }`;

  const sidebarContent = (
    <div className="flex flex-col h-full bg-slate-900 text-white">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800">
        <Link to="/admin" onClick={() => setSidebarOpen(false)}>
          <BrandLogo light size="sm" />
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 text-slate-400 hover:text-white"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto" aria-label="Admin Sidebar">
        <NavLink to="/admin" end className={navLinkClass} onClick={() => setSidebarOpen(false)}>
          <BarChart3 className="w-4 h-4 shrink-0" />
          Overview &amp; Analytics
        </NavLink>
        <NavLink to="/admin/upload" className={navLinkClass} onClick={() => setSidebarOpen(false)}>
          <UploadCloud className="w-4 h-4 shrink-0" />
          Upload PNGs
        </NavLink>
        <NavLink to="/admin/images" className={navLinkClass} onClick={() => setSidebarOpen(false)}>
          <Images className="w-4 h-4 shrink-0" />
          Manage Images
        </NavLink>
        <NavLink to="/admin/upload-vector" className={navLinkClass} onClick={() => setSidebarOpen(false)}>
          <UploadCloud className="w-4 h-4 shrink-0" />
          Upload CDR / Vector
        </NavLink>
        <NavLink to="/admin/vectors" className={navLinkClass} onClick={() => setSidebarOpen(false)}>
          <FileCode2 className="w-4 h-4 shrink-0" />
          Manage Vectors
        </NavLink>
        <NavLink to="/admin/categories" className={navLinkClass} onClick={() => setSidebarOpen(false)}>
          <FolderKanban className="w-4 h-4 shrink-0" />
          Categories
        </NavLink>
        {isSuperAdmin && (
          <NavLink to="/admin/settings" className={navLinkClass} onClick={() => setSidebarOpen(false)}>
            <Settings className="w-4 h-4 shrink-0" />
            Settings &amp; Ads
          </NavLink>
        )}
      </nav>

      <div className="p-4 border-t border-slate-800 space-y-3">
        <div className="px-2">
          <div className="text-xs font-semibold text-white truncate">
            {adminProfile?.name}
          </div>
          <div className="text-[11px] text-slate-400 truncate">
            {adminProfile?.email} · {adminProfile?.role === 'super_admin' ? 'Super Admin' : 'Editor'}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/"
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Public Site
          </Link>
          <button
            type="button"
            onClick={() => void signOut()}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-300 bg-slate-800 hover:bg-red-600/90 hover:text-white rounded-lg transition-colors cursor-pointer"
            title="Sign Out"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <SeoHead title={`${title} – PNGbin Admin`} description="PNGbin.com Admin Dashboard" noIndex />

      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[260px] shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-[260px] h-full">{sidebarContent}</div>
          <div
            className="flex-1 bg-slate-900/50"
            onClick={() => setSidebarOpen(false)}
          />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Open admin menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm text-slate-500 flex items-center gap-2 truncate">
              <span>Admin</span>
              <span aria-hidden="true">/</span>
              <span className="font-display font-semibold text-slate-900 truncate">{title}</span>
            </div>
          </div>

          <Link
            to="/admin/upload"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <UploadCloud className="w-3.5 h-3.5" />
            Upload PNGs
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
