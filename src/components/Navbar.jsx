import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { site } from "../data/site.js";

const NAV_ITEMS = [
  { label: "ABOUT", mobileLabel: "About", hash: "about" },
  { label: "WORK", mobileLabel: "Work", hash: "work" },
  { label: "ARCHITECTURE", mobileLabel: "Systems", hash: "architecture" },
  { label: "FIELD NOTES", mobileLabel: "Notes", hash: "notes", route: "/field-notes" },
  { label: "STACK", mobileLabel: "Stack", hash: "stack" },
  { label: "CONTACT", mobileLabel: "Contact", hash: "contact" },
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

function NavIcon({ hash }) {
  const props = {
    width: 16,
    height: 16,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.5",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
  };

  switch (hash) {
    case "about":
      return (
        <svg {...props}>
          <circle cx="12" cy="8" r="4" />
          <path d="M5 20a7 7 0 0 1 14 0" />
        </svg>
      );
    case "work":
      return (
        <svg {...props}>
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <path d="m8 10 3 3-3 3" />
          <path d="M13 16h3" />
        </svg>
      );
    case "architecture":
      return (
        <svg {...props}>
          <rect x="9" y="3" width="6" height="5" rx="1" />
          <rect x="3" y="16" width="6" height="5" rx="1" />
          <rect x="15" y="16" width="6" height="5" rx="1" />
          <path d="M12 8v4m0 0H6v4m6-4h6v4" />
        </svg>
      );
    case "notes":
      return (
        <svg {...props}>
          <path d="M6 3h10l4 4v14H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
          <path d="M15 3v5h5" />
          <path d="M8 12h8M8 16h6" />
        </svg>
      );
    case "stack":
      return (
        <svg {...props}>
          <path d="m12 3 9 4.5-9 4.5-9-4.5L12 3Z" />
          <path d="m3 12 9 4.5 9-4.5" />
          <path d="m3 16.5 9 4.5 9-4.5" />
        </svg>
      );
    case "contact":
      return (
        <svg {...props}>
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="m3 7 9 6 9-6" />
        </svg>
      );
    default:
      return null;
  }
}

export default function Navbar() {
  const [activeHash, setActiveHash] = useState("");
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

  function toggleTheme() {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }

  function getTarget(item) {
    if (pathname === "/") return `/#${item.hash}`;
    if (
      item.route &&
      (pathname.startsWith("/field-notes") || pathname.startsWith("/notes"))
    ) {
      return item.route;
    }
    return `/#${item.hash}`;
  }

  function handleNavClick(e, item) {
    e.preventDefault();

    if (pathname === "/") {
      const el = document.getElementById(item.hash);
      if (el) {
        setActiveHash(item.hash);
        el.scrollIntoView({ behavior: "smooth" });
        window.history.replaceState(null, "", `${import.meta.env.BASE_URL}#${item.hash}`);
      }
      return;
    }

    if (
      item.route &&
      (pathname.startsWith("/field-notes") || pathname.startsWith("/notes"))
    ) {
      if (pathname === item.route || pathname === "/notes") {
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
            <span className="nav-brand-full">MOHASIN KHAN</span>
            <span className="nav-brand-short">{site.short.toUpperCase()}</span>
          </Link>

          <nav className="nav-center" aria-label="Primary">
            <ul className="nav-links">
              {NAV_ITEMS.map((item) => {
                const isRouteActive =
                  (item.route &&
                    (pathname.startsWith("/field-notes") || pathname.startsWith("/notes"))) ||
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
          </nav>

          <div className="nav-right-actions">
            <button
              type="button"
              className="theme-toggle nav-desktop-toggle"
              onClick={toggleTheme}
              aria-label={toggleLabel}
              title={toggleLabel}
            >
              <ThemeIcon theme={theme} />
            </button>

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
            </div>
          </div>
        </div>
      </header>

      <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
        <ul className="mobile-bottom-list">
          {NAV_ITEMS.map((item) => {
            const isRouteActive =
              (item.route &&
                (pathname.startsWith("/field-notes") || pathname.startsWith("/notes"))) ||
              (item.hash === "work" && pathname.startsWith("/work"));
            const isScrollActive = pathname === "/" && activeHash === item.hash;
            const isActive = isRouteActive || isScrollActive;
            return (
              <li key={item.label} className="mobile-bottom-item">
                <Link
                  to={getTarget(item)}
                  className={`mobile-bottom-link ${isActive ? "is-active" : ""}`.trim()}
                  aria-label={item.label}
                  aria-current={isRouteActive ? "page" : undefined}
                  onClick={(e) => handleNavClick(e, item)}
                >
                  <NavIcon hash={item.hash} />
                  <span className="mobile-bottom-label">{item.mobileLabel}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
