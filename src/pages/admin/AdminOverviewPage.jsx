import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchAdminPosts } from "../../lib/postsApi.js";

function formatShortDate(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return "—";
  }
}

export default function AdminOverviewPage() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    document.title = "Overview — Field Notes CMS";
    fetchAdminPosts()
      .then((data) => setPosts(data))
      .catch((err) => setError(err?.message || "Failed to load articles."))
      .finally(() => setLoading(false));
  }, []);

  const total = posts.length;
  const published = posts.filter((p) => p.status === "PUBLISHED");
  const drafts = posts.filter((p) => p.status === "DRAFT");
  const recentlyUpdated = [...posts]
    .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at))
    .slice(0, 5);
  const recentlyPublished = [...published]
    .sort((a, b) => new Date(b.published_at || 0) - new Date(a.published_at || 0))
    .slice(0, 5);

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h1 className="admin-page-title">Overview</h1>
          <p className="muted" style={{ fontSize: "0.9rem" }}>
            Field Notes publishing summary from Supabase PostgreSQL.
          </p>
        </div>
        <Link to="/admin/articles/new" className="btn-primary">
          + Create Article
        </Link>
      </div>

      {error && (
        <div className="form-feedback is-error" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <p className="muted">Loading overview...</p>
      ) : (
        <>
          <div className="admin-stats-grid">
            <div className="admin-stat-card">
              <span className="admin-stat-label">TOTAL ARTICLES</span>
              <span className="admin-stat-value">{total}</span>
            </div>
            <div className="admin-stat-card">
              <span className="admin-stat-label">PUBLISHED</span>
              <span className="admin-stat-value" style={{ color: "var(--accent-ink)" }}>
                {published.length}
              </span>
            </div>
            <div className="admin-stat-card">
              <span className="admin-stat-label">DRAFTS</span>
              <span className="admin-stat-value">{drafts.length}</span>
            </div>
          </div>

          <div className="admin-two-col">
            <section className="admin-panel">
              <h2 className="admin-panel-title">Recently Updated</h2>
              {recentlyUpdated.length === 0 ? (
                <p className="muted" style={{ fontSize: "0.9rem" }}>
                  No articles yet. Create your first field note.
                </p>
              ) : (
                <ul className="admin-compact-list">
                  {recentlyUpdated.map((post) => (
                    <li key={post.id} className="admin-compact-row">
                      <Link to={`/admin/articles/${post.id}`} className="admin-row-title">
                        {post.title}
                      </Link>
                      <span className="admin-row-meta">
                        <span className={`status-badge ${post.status === "PUBLISHED" ? "is-pub" : ""}`}>
                          {post.status}
                        </span>
                        <span>{formatShortDate(post.updated_at)}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="admin-panel">
              <h2 className="admin-panel-title">Recently Published</h2>
              {recentlyPublished.length === 0 ? (
                <p className="muted" style={{ fontSize: "0.9rem" }}>
                  No published articles yet.
                </p>
              ) : (
                <ul className="admin-compact-list">
                  {recentlyPublished.map((post) => (
                    <li key={post.id} className="admin-compact-row">
                      <Link to={`/admin/articles/${post.id}`} className="admin-row-title">
                        {post.title}
                      </Link>
                      <span className="admin-row-meta">
                        <span>{post.category}</span>
                        <span>{formatShortDate(post.published_at)}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
