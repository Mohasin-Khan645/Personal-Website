import { useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { routerBasename } from "./data/site.js";
import Navbar from "./components/Navbar.jsx";
import Footer from "./components/Footer.jsx";
import HomePage from "./pages/HomePage.jsx";
import ProjectPage from "./pages/ProjectPage.jsx";
import NotesIndexPage from "./pages/NotesIndexPage.jsx";
import NotePage from "./pages/NotePage.jsx";
import ResumePage from "./pages/ResumePage.jsx";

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

export default function App() {
  return (
    <BrowserRouter basename={routerBasename()}>
      <SpaRedirectHandler />
      <ScrollManager />
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <Navbar />
      <main id="main-content">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/work/:slug" element={<ProjectPage />} />
          <Route path="/notes" element={<NotesIndexPage />} />
          <Route path="/notes/:slug" element={<NotePage />} />
          <Route path="/resume" element={<ResumePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
    </BrowserRouter>
  );
}
