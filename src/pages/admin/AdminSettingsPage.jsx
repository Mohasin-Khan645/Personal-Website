import { useEffect } from "react";
import { useAuth } from "../../contexts/AuthContext.jsx";

export default function AdminSettingsPage() {
  const { user, isConfigured } = useAuth();

  useEffect(() => {
    document.title = "Settings — Field Notes CMS";
  }, []);

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h1 className="admin-page-title">Settings</h1>
          <p className="muted" style={{ fontSize: "0.9rem" }}>
            CMS session, single-admin authorization, and deployment checklist.
          </p>
        </div>
      </div>

      <div className="admin-two-col">
        <section className="admin-panel">
          <h2 className="admin-panel-title">Administrator Session</h2>
          <div className="stack-list">
            <div className="stack-row">
              <span className="stack-label">Supabase</span>
              <span>{isConfigured ? "Configuration present" : "Missing env vars"}</span>
            </div>
            <div className="stack-row">
              <span className="stack-label">Admin Email</span>
              <span>{user?.email || "—"}</span>
            </div>
            <div className="stack-row">
              <span className="stack-label">User UUID</span>
              <span className="mono" style={{ fontSize: "0.78rem", wordBreak: "break-all" }}>
                {user?.id || "—"}
              </span>
            </div>
          </div>
        </section>

        <section className="admin-panel">
          <h2 className="admin-panel-title">RLS Policy Checklist</h2>
          <p className="muted" style={{ fontSize: "0.9rem", lineHeight: 1.65 }}>
            Your database policies in <code>supabase/migrations/001_field_notes_cms.sql</code>{" "}
            authorize writes exclusively for your single Supabase user UUID shown on the left.
            Public visitors can read only rows where <code>status = &apos;PUBLISHED&apos;</code>.
          </p>
        </section>
      </div>
    </div>
  );
}
