import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { site } from "../data/site.js";

const NAV_ITEMS = [
  { label: "ABOUT", hash: "about" },
  { label: "WORK", hash: "work" },
  { label: "FIELD NOTES", hash: "notes", route: "/notes" },
  { label: "STACK", hash: "stack" },
  { label: "CONTACT", hash: "contact" },
];

function getInitialTheme() {
  if (typeof document === "undefined") return "dark";
  const attr = document.documentElement.getAttribute("data-theme");
  return attr === "light" ? "light" : "dark";
}

function ThemeIcon({ theme }) {
  if (theme === "dark") {
    return (
      <svg
        width="15"
        height="15"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2" />
        <path d="M12 20v2" />
        <path d="m4.93 4.93 1.41 1.41" />
        <path d="m17.66 17.66 1.41 1.41" />
        <path d="M2 12h2" />
        <path d="M20 12h2" />
        <path d="m6.34 17.66-1.41 1.41" />
        <path d="m19.07 4.93-1.41 1.41" />
      </svg>
    );
  }

  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
    </svg>
  );
}

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [activeHash, setActiveHash] = useState("about");
  const [theme, setTheme] = useState(getInitialTheme);
  const { pathname } = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem("theme", theme);
    } catch {
      // Ignore storage errors in restricted contexts
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute("content", theme === "light" ? "#F4F3EE" : "#0D0F0E");
    }
  }, [theme]);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (pathname !== "/") {
      setActiveHash("");
      return;
    }

    const ids = NAV_ITEMS.map((item) => item.hash);
    const elements = ids.map((id) => document.getElementById(id)).filter(Boolean);
    if (!elements.length || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target?.id) {
          setActiveHash(visible[0].target.id);
        }
      },
      { rootMargin: "-20% 0px -55% 0px", threshold: 0 }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [pathname]);

  useEffect(() => {
    document.body.classList.toggle("menu-open", open);
    return () => {
      document.body.classList.remove("menu-open");
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onResize = () => {
      if (window.innerWidth >= 768) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
    };
  }, [open]);

  function toggleTheme() {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }

  function getTarget(item) {
    if (pathname === "/") return `/#${item.hash}`;
    if (item.route && pathname.startsWith("/notes")) return item.route;
    return `/#${item.hash}`;
  }

  function handleNavClick(e, item) {
    e.preventDefault();
    setOpen(false);

    if (pathname === "/") {
      const el = document.getElementById(item.hash);
      if (el) {
        setActiveHash(item.hash);
        el.scrollIntoView({ behavior: "smooth" });
        window.history.replaceState(null, "", `${import.meta.env.BASE_URL}#${item.hash}`);
      }
      return;
    }

    if (item.route && pathname.startsWith("/notes")) {
      if (pathname === item.route) {
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        navigate(item.route);
      }
      return;
    }

    navigate(`/#${item.hash}`);
  }

  const toggleLabel = theme === "dark" ? "Switch to light mode" : "Switch to dark mode";

  return (
    <>
      <header className="site-header">
        <div className="container nav-inner">
          <Link to="/" className="nav-brand">
            {site.short.toUpperCase()}
          </Link>

          <nav className="nav-right" aria-label="Primary">
            <ul className="nav-links">
              {NAV_ITEMS.map((item) => {
                const isRouteActive =
                  (item.route && pathname.startsWith(item.route)) ||
                  (item.hash === "work" && pathname.startsWith("/work"));
                const isScrollActive = pathname === "/" && activeHash === item.hash;
                const isActive = isRouteActive || isScrollActive;
                return (
                  <li key={item.label}>
                    <Link
                      to={getTarget(item)}
                      className={`nav-link ${isActive ? "is-active" : ""}`.trim()}
                      aria-current={isRouteActive ? "page" : undefined}
                      onClick={(e) => handleNavClick(e, item)}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>

            <button
              type="button"
              className="theme-toggle"
              onClick={toggleTheme}
              aria-label={toggleLabel}
              title={toggleLabel}
            >
              <ThemeIcon theme={theme} />
            </button>
          </nav>

          <div className="nav-mobile-controls">
            <button
              type="button"
              className="theme-toggle"
              onClick={toggleTheme}
              aria-label={toggleLabel}
              title={toggleLabel}
            >
              <ThemeIcon theme={theme} />
            </button>

            <button
              type="button"
              className="nav-toggle"
              aria-expanded={open}
              aria-controls="mobile-nav-drawer"
              onClick={() => setOpen((prev) => !prev)}
            >
              {open ? "CLOSE" : "MENU"}
            </button>
          </div>
        </div>
      </header>

      {open && (
        <div
          id="mobile-nav-drawer"
          className="mobile-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          <ul className="mobile-drawer-list">
            {NAV_ITEMS.map((item) => (
              <li key={item.label}>
                <Link
                  to={getTarget(item)}
                  className="mobile-drawer-link"
                  onClick={(e) => handleNavClick(e, item)}
                >
                  <span>{item.label}</span>
                  <span aria-hidden="true">→</span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mobile-drawer-status">
            <span className="status-dot" aria-hidden="true" />
            OPEN TO OPPORTUNITIES
          </div>
        </div>
      )}
    </>
  );
}
