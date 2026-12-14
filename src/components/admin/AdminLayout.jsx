import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext.jsx";

const ADMIN_LINKS = [
  { to: "/admin", label: "Overview", end: true },
  { to: "/admin/articles", label: "All Articles" },
  { to: "/admin/articles/new", label: "Create Article" },
  { to: "/admin/categories", label: "Categories" },
  { to: "/admin/media", label: "Media Library" },
  { to: "/admin/settings", label: "Settings" },
];

export default function AdminLayout() {
  const { user, signOut } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const logoutInProgressRef = useRef(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  async function handleLogout() {
    if (logoutInProgressRef.current) return;
    logoutInProgressRef.current = true;
    setLoggingOut(true);
    setLogoutError("");
    try {
      const result = await signOut();
      if (!result?.signedOut) {
        throw new Error("Logout could not be verified. Please try again.");
      }
      navigate("/admin/login", { replace: true });
    } catch (err) {
      setLogoutError(err?.message || "Logout failed. Please try again.");
    } finally {
      logoutInProgressRef.current = false;
      setLoggingOut(false);
    }
  }

  return (
    <div className="admin-shell">
      <header className="admin-topbar">
        <div className="admin-topbar-left">
          <button
            type="button"
            className="admin-menu-btn"
            aria-expanded={sidebarOpen}
            aria-label="Toggle admin sidebar"
            onClick={() => setSidebarOpen((prev) => !prev)}
          >
            {sidebarOpen ? "CLOSE" : "MENU"}
          </button>
          <Link to="/admin" className="admin-brand">
            FIELD NOTES · ADMIN
          </Link>
        </div>

        <div className="admin-topbar-right">
          <Link to="/field-notes" className="text-link" style={{ fontSize: "0.75rem" }}>
            Public Notes ↗
          </Link>
          <Link to="/" className="text-link" style={{ fontSize: "0.75rem" }}>
            Portfolio ↗
          </Link>
        </div>
      </header>

      <div className="admin-body">
        <aside className={`admin-sidebar ${sidebarOpen ? "is-open" : ""}`.trim()}>
          <nav aria-label="Admin navigation" className="admin-nav">
            {ADMIN_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `admin-nav-link ${isActive ? "is-active" : ""}`.trim()
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="admin-sidebar-foot">
            <div className="admin-user-email" title={user?.email || ""}>
              {user?.email || "Administrator"}
            </div>
            <button type="button" className="admin-logout-btn" disabled={loggingOut} onClick={handleLogout}>
              {loggingOut ? "Logging out..." : "Logout →"}
            </button>
          </div>
        </aside>

        <main className="admin-main">
          {logoutError && (
            <div className="form-feedback is-error" role="alert">
              {logoutError}
            </div>
          )}
          <Outlet />
        </main>
      </div>
    </div>
  );
}
