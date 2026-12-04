import { lazy, Suspense, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Layout } from './components/Layout';
import { AssortmentBuilderSkeleton, PageRouteSkeleton } from './components/Skeletons';
import { SplashScreen } from './components/SplashScreen';
import { AppProvider, useApp } from './context/AppContext';
import { HomePage } from './pages/HomePage';
import { subscribeToPwaUpdate } from './pwa/registerPwa';
import { getCurrentAdminSession, type AdminSession } from './services/authService';

const CatalogPage = lazy(() =>
  import('./pages/CatalogPage').then((m) => ({ default: m.CatalogPage }))
);
const AssortmentBuilderPage = lazy(() =>
  import('./pages/AssortmentBuilderPage').then((m) => ({ default: m.AssortmentBuilderPage }))
);
const FavoritesPage = lazy(() =>
  import('./pages/FavoritesPage').then((m) => ({ default: m.FavoritesPage }))
);
const OrderHistoryPage = lazy(() =>
  import('./pages/OrderHistoryPage').then((m) => ({ default: m.OrderHistoryPage }))
);
const AboutPage = lazy(() =>
  import('./pages/AboutPage').then((m) => ({ default: m.AboutPage }))
);
const AdminLoginPage = lazy(() =>
  import('./pages/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage }))
);
const AdminDashboardPage = lazy(() =>
  import('./pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);

const ADMIN_HASH = '#lamsatoumiadmin-one';

function PwaUpdateBanner() {
  const { language } = useApp();
  const [applyUpdate, setApplyUpdate] = useState<(() => void) | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    return subscribeToPwaUpdate((apply) => {
      setApplyUpdate(() => apply);
      setDismissed(false);
    });
  }, []);

  if (!applyUpdate || dismissed) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 lg:bottom-4 start-4 z-50 max-w-sm bg-[#563321] text-[#FAF4E9] border border-[#B88A3D]/70 rounded-[10px] px-4 py-3 shadow-xl flex items-center gap-3 text-xs"
    >
      <span className="flex-1 leading-snug">
        {language === 'ar'
          ? 'يتوفر تحديث جديد للتطبيق.'
          : language === 'en'
          ? 'A new version of Lamsat Oumi is ready.'
          : 'Une nouvelle version de Lamsat Oumi est prête.'}
      </span>
      <button
        type="button"
        onClick={() => applyUpdate()}
        className="px-3 py-1.5 rounded-[6px] bg-[#B88A3D] text-white font-semibold whitespace-nowrap cursor-pointer hover:bg-[#9E7531] transition-colors"
      >
        {language === 'ar' ? 'تحديث' : language === 'en' ? 'Update' : 'Actualiser'}
      </button>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Fermer"
        className="text-[#E5D5BE] hover:text-white px-1 cursor-pointer"
      >
        ✕
      </button>
    </div>
  );
}

function AdminPortal() {
  const [session, setSession] = useState<AdminSession | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let robotsMeta = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (!robotsMeta) {
      robotsMeta = document.createElement('meta');
      robotsMeta.name = 'robots';
      document.head.appendChild(robotsMeta);
    }
    robotsMeta.content = 'noindex, nofollow';

    let active = true;
    void getCurrentAdminSession().then((s) => {
      if (!active) return;
      setSession(s);
      setChecking(false);
    });
    return () => {
      active = false;
    };
  }, []);

  if (checking) {
    return (
      <div className="min-h-screen bg-[#F3E9D8] flex items-center justify-center text-sm text-[#70452F]">
        Vérification de la session administrateur...
      </div>
    );
  }

  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F3E9D8] flex items-center justify-center text-sm text-[#70452F]">
          Chargement de l’espace administrateur...
        </div>
      }
    >
      {!session ? (
        <AdminLoginPage onAuthenticated={(newSession) => setSession(newSession)} />
      ) : (
        <AdminDashboardPage onLoggedOut={() => setSession(null)} />
      )}
    </Suspense>
  );
}

function AppRoutes() {
  const location = useLocation();
  const [windowHash, setWindowHash] = useState(() =>
    typeof window !== 'undefined' ? window.location.hash : ''
  );

  useEffect(() => {
    const syncHash = () => setWindowHash(window.location.hash);
    syncHash();
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, [location]);

  const activeHash = location.hash || windowHash;
  const isAdminHash = activeHash === ADMIN_HASH;

  if (isAdminHash) {
    if (location.pathname !== '/') {
      return <Navigate to={`/${ADMIN_HASH}`} replace />;
    }
    return <AdminPortal />;
  }

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<HomePage />} />
        <Route
          path="/catalog"
          element={
            <Suspense fallback={<PageRouteSkeleton />}>
              <CatalogPage />
            </Suspense>
          }
        />
        <Route
          path="/assortment"
          element={
            <Suspense fallback={<AssortmentBuilderSkeleton />}>
              <AssortmentBuilderPage />
            </Suspense>
          }
        />
        <Route
          path="/favorites"
          element={
            <Suspense fallback={<PageRouteSkeleton />}>
              <FavoritesPage />
            </Suspense>
          }
        />
        <Route
          path="/history"
          element={
            <Suspense fallback={<PageRouteSkeleton />}>
              <OrderHistoryPage />
            </Suspense>
          }
        />
        <Route
          path="/about"
          element={
            <Suspense fallback={<PageRouteSkeleton />}>
              <AboutPage />
            </Suspense>
          }
        />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AppProvider>
      <SplashScreen />
      <PwaUpdateBanner />
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AppProvider>
  );
}
