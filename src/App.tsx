import { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { AuthProvider } from './context/AuthContext';
import { CatalogProvider } from './context/CatalogContext';
import { CompareProvider } from './context/CompareContext';
import { AdminPage } from './pages/AdminPage';
import { AppsPage } from './pages/AppsPage';
import { ArticleDetailPage } from './pages/ArticleDetailPage';
import { ArticlesPage } from './pages/ArticlesPage';
import { BrandsPage } from './pages/BrandsPage';
import { ComparePage } from './pages/ComparePage';
import { HomePage } from './pages/HomePage';
import { PhoneDetailPage } from './pages/PhoneDetailPage';
import { RecommendPage } from './pages/RecommendPage';
import { AboutPage, ContactPage, PrivacyPage } from './pages/StaticPages';

function ScrollReset() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <CatalogProvider>
          <CompareProvider>
            <BrowserRouter>
              <ScrollReset />
              <Layout>
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/brands" element={<BrandsPage />} />
                  <Route path="/phones/:slug" element={<PhoneDetailPage />} />
                  <Route path="/compare" element={<ComparePage />} />
                  <Route path="/recommend" element={<RecommendPage />} />
                  <Route path="/apps" element={<AppsPage />} />
                  <Route path="/reviews" element={<ArticlesPage mode="review" />} />
                  <Route path="/articles" element={<ArticlesPage mode="article" />} />
                  <Route path="/articles/:slug" element={<ArticleDetailPage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/contact" element={<ContactPage />} />
                  <Route path="/privacy" element={<PrivacyPage />} />
                  <Route path="/admin" element={<AdminPage />} />
                  <Route path="*" element={<HomePage />} />
                </Routes>
              </Layout>
            </BrowserRouter>
          </CompareProvider>
        </CatalogProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
