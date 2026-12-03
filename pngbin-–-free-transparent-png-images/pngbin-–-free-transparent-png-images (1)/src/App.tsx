import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext.tsx';
import { CatalogProvider } from './contexts/CatalogContext.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { Footer } from './components/Footer.tsx';
import { Navbar } from './components/Navbar.tsx';
import { CatalogPage } from './pages/CatalogPage.tsx';
import { CategoriesPage } from './pages/CategoriesPage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { ImageDetailPage } from './pages/ImageDetailPage.tsx';
import { ImageToolsPage } from './pages/ImageToolsPage.tsx';
import { AboutPage, ContactPage, LegalPage } from './pages/StaticPages.tsx';
import { VectorDetailPage } from './pages/VectorDetailPage.tsx';
import { VectorsPage } from './pages/VectorsPage.tsx';
import { AdminCategoriesPage } from './pages/admin/AdminCategoriesPage.tsx';
import { AdminImagesPage } from './pages/admin/AdminImagesPage.tsx';
import { AdminLoginPage } from './pages/admin/AdminLoginPage.tsx';
import { AdminOverviewPage } from './pages/admin/AdminOverviewPage.tsx';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage.tsx';
import { AdminUploadPage } from './pages/admin/AdminUploadPage.tsx';
import { AdminUploadVectorPage } from './pages/admin/AdminUploadVectorPage.tsx';
import { AdminVectorsPage } from './pages/admin/AdminVectorsPage.tsx';

const ScrollToTop: React.FC = () => {
  const { pathname, search } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname, search]);
  return null;
};

const PublicLayout: React.FC = () => (
  <div className="min-h-screen flex flex-col bg-white text-slate-900">
    <Navbar />
    <main className="flex-1">
      <Outlet />
    </main>
    <Footer />
  </div>
);

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <CatalogProvider>
          <BrowserRouter>
            <ScrollToTop />
            <Routes>
              {/* Private Owner Login Route (not linked anywhere in public UI) */}
              <Route path="/owner-portal-pngbin" element={<AdminLoginPage />} />
              <Route path="/admin/login" element={<Navigate to="/" replace />} />

              {/* Admin Routes */}
              <Route path="/admin" element={<AdminOverviewPage />} />
              <Route path="/admin/upload" element={<AdminUploadPage />} />
              <Route path="/admin/images" element={<AdminImagesPage />} />
              <Route path="/admin/upload-vector" element={<AdminUploadVectorPage />} />
              <Route path="/admin/vectors" element={<AdminVectorsPage />} />
              <Route path="/admin/categories" element={<AdminCategoriesPage />} />
              <Route path="/admin/settings" element={<AdminSettingsPage />} />

              {/* Public Storefront Routes */}
              <Route element={<PublicLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/all" element={<CatalogPage mode="all" />} />
                <Route path="/vectors" element={<VectorsPage />} />
                <Route path="/vectors/:vectorSlug" element={<VectorDetailPage />} />
                <Route path="/vectors/:vectorSlug/*" element={<VectorDetailPage />} />
                <Route path="/categories" element={<CategoriesPage />} />
                <Route path="/category/:slug" element={<CatalogPage mode="category" />} />
                <Route path="/latest" element={<CatalogPage mode="latest" />} />
                <Route path="/popular" element={<CatalogPage mode="popular" />} />
                <Route path="/featured" element={<Navigate to="/popular" replace />} />
                <Route path="/search" element={<CatalogPage mode="search" />} />
                <Route path="/tools" element={<ImageToolsPage />} />
                <Route path="/tools/:toolSlug" element={<ImageToolsPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/privacy-policy" element={<LegalPage type="privacy" />} />
                <Route path="/terms" element={<LegalPage type="terms" />} />
                <Route path="/dmca" element={<LegalPage type="dmca" />} />
                <Route path="/disclaimer" element={<LegalPage type="disclaimer" />} />
                <Route path="/:categorySlug/:imageSlug" element={<ImageDetailPage />} />
                <Route path="/:categorySlug/:imageSlug/*" element={<ImageDetailPage />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </CatalogProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
