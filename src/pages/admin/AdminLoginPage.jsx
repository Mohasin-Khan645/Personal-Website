import { useEffect, useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext.jsx";

export default function AdminLoginPage() {
  const { isConfigured, session, loading, authError, signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const location = useLocation();

  useEffect(() => {
    document.title = "Admin Login — Field Notes CMS";
  }, []);

  if (!loading && session) {
    const dest = location.state?.from && location.state.from !== "/admin/login"
      ? location.state.from
      : "/admin";
    return <Navigate to={dest} replace />;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (!email.trim() || !password) {
      setError("Enter both your administrator email and password.");
      return;
    }
    setSubmitting(true);
    try {
      await signIn(email, password);
    } catch (err) {
      setError(err?.message || "Invalid login credentials.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="admin-auth-wrap">
      <div className="admin-auth-card">
        <div className="admin-auth-head">
          <span className="mono muted" style={{ fontSize: "0.72rem", letterSpacing: "0.12em" }}>
            FIELD NOTES CMS
          </span>
          <h1 className="admin-auth-title">Administrator Sign In</h1>
          <p className="muted" style={{ fontSize: "0.9rem" }}>
            Private single-author publishing access.
          </p>
        </div>

        {!isConfigured ? (
          <div className="admin-setup-box">
            <p className="admin-setup-title">Supabase configuration required</p>
            <p className="muted" style={{ fontSize: "0.88rem", lineHeight: 1.55 }}>
              Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> to your{" "}
              <code>.env</code> and Netlify environment variables, run{" "}
              <code>supabase/migrations/001_field_notes_cms.sql</code>, and create your admin
              account in Supabase Auth.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="admin-auth-form">
            <div className="field">
              <label className="field-label" htmlFor="admin-email">
                Email
              </label>
              <input
                id="admin-email"
                type="email"
                autoComplete="email"
                required
                className="field-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@example.com"
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="admin-password">
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                autoComplete="current-password"
                required
                className="field-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
              />
            </div>

            {(error || authError) && (
              <div className="form-feedback is-error" role="alert">
                {error || authError}
              </div>
            )}

            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? "Signing in..." : "Sign In →"}
            </button>
          </form>
        )}

        <div className="admin-auth-foot">
          <Link to="/" className="text-link">
            ← Return to Portfolio
          </Link>
        </div>
      </div>
    </div>
  );
}
