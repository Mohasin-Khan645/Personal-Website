import { Suspense, lazy, useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { routerBasename } from "./data/site.js";
import { AuthProvider } from "./contexts/AuthContext.jsx";
import Navbar from "./components/Navbar.jsx";
import Footer from "./components/Footer.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import HomePage from "./pages/HomePage.jsx";
import ProjectPage from "./pages/ProjectPage.jsx";
import NotesIndexPage from "./pages/NotesIndexPage.jsx";
import ResumePage from "./pages/ResumePage.jsx";

const NotePage = lazy(() => import("./pages/NotePage.jsx"));
const AdminLayout = lazy(() => import("./components/admin/AdminLayout.jsx"));
const AdminLoginPage = lazy(() => import("./pages/admin/AdminLoginPage.jsx"));
const AdminOverviewPage = lazy(() => import("./pages/admin/AdminOverviewPage.jsx"));
const AdminArticlesPage = lazy(() => import("./pages/admin/AdminArticlesPage.jsx"));
const AdminEditorPage = lazy(() => import("./pages/admin/AdminEditorPage.jsx"));
const AdminCategoriesPage = lazy(() => import("./pages/admin/AdminCategoriesPage.jsx"));
const AdminMediaPage = lazy(() => import("./pages/admin/AdminMediaPage.jsx"));
const AdminSettingsPage = lazy(() => import("./pages/admin/AdminSettingsPage.jsx"));

function RouteFallback() {
  return (
    <div className="detail-page">
      <div className="container">
        <p className="muted">Loading...</p>
      </div>
    </div>
  );
}

function SpaRedirectHandler() {
  const navigate = useNavigate();

  useEffect(() => {
    const saved = sessionStorage.getItem("spa-redirect");
    if (saved) {
      sessionStorage.removeItem("spa-redirect");
      navigate(saved, { replace: true });
    }
  }, [navigate]);

  return null;
}

function ScrollManager() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const id = hash.slice(1);
      const frame = requestAnimationFrame(() => {
        const target = document.getElementById(id);
        if (target) target.scrollIntoView();
      });
      return () => cancelAnimationFrame(frame);
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);

  return null;
}

function AppShell() {
  const { pathname } = useLocation();
  const isAdminRoute = pathname.startsWith("/admin");

  if (isAdminRoute) {
    return (
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminOverviewPage />} />
              <Route path="articles" element={<AdminArticlesPage />} />
              <Route path="articles/new" element={<AdminEditorPage />} />
              <Route path="articles/:id" element={<AdminEditorPage />} />
              <Route path="categories" element={<AdminCategoriesPage />} />
              <Route path="media" element={<AdminMediaPage />} />
              <Route path="settings" element={<AdminSettingsPage />} />
            </Route>
          </Route>
          <Route path="/admin/*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </Suspense>
    );
  }

  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <Navbar />
      <main id="main-content">
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/work/:slug" element={<ProjectPage />} />
            <Route path="/field-notes" element={<NotesIndexPage />} />
            <Route path="/field-notes/:slug" element={<NotePage />} />
            <Route path="/notes" element={<NotesIndexPage />} />
            <Route path="/notes/:slug" element={<NotePage />} />
            <Route path="/resume" element={<ResumePage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>
      <Footer />
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter basename={routerBasename()}>
        <SpaRedirectHandler />
        <ScrollManager />
        <AppShell />
      </BrowserRouter>
    </AuthProvider>
  );
}
