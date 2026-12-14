import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { mergeCategories } from "../../lib/categories.js";
import { deletePost, fetchAdminPostById, fetchAdminPosts, updatePost } from "../../lib/postsApi.js";
import { tiptapToMarkdown } from "../../lib/tiptapUtils.js";

function formatDate(iso) {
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

export default function AdminArticlesPage() {
  const [searchParams] = useSearchParams();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState(searchParams.get("category") || "ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [busyId, setBusyId] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const data = await fetchAdminPosts();
      setPosts(data);
    } catch (err) {
      setError(err?.message || "Failed to load articles.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    document.title = "All Articles — Field Notes CMS";
    load();
  }, []);

  const categories = useMemo(() => mergeCategories(posts), [posts]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return posts.filter((post) => {
      if (category !== "ALL" && post.category !== category) return false;
      if (statusFilter !== "ALL" && post.status !== statusFilter) return false;
      if (q) {
        const hay = `${post.title} ${post.slug} ${post.excerpt || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [posts, category, statusFilter, search]);

  async function handleToggleStatus(post) {
    setBusyId(post.id);
    setError("");
    try {
      const full = await fetchAdminPostById(post.id);
      if (!full) throw new Error("Article not found.");
      const nextStatus = full.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
      const updated = await updatePost(full.id, {
        ...full,
        status: nextStatus,
        published_at:
          nextStatus === "PUBLISHED" ? full.published_at || new Date().toISOString() : full.published_at,
      }, { expectedUpdatedAt: full.updated_at });
      setPosts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    } catch (err) {
      setError(err?.message || "Failed to update article status.");
    } finally {
      setBusyId("");
    }
  }

  async function handleDelete(post) {
    const ok = window.confirm(
      `Permanently delete "${post.title}"? This action cannot be undone.`
    );
    if (!ok) return;
    setBusyId(post.id);
    setError("");
    try {
      await deletePost(post.id, { expectedUpdatedAt: post.updated_at });
      setPosts((prev) => prev.filter((p) => p.id !== post.id));
    } catch (err) {
      setError(err?.message || "Failed to delete article.");
    } finally {
      setBusyId("");
    }
  }

  async function handleExportMarkdown(post) {
    try {
      const full = await fetchAdminPostById(post.id);
      if (!full) return;
      const md = tiptapToMarkdown(full);
      const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${full.slug || "field-note"}.md`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err?.message || "Failed to export Markdown.");
    }
  }

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h1 className="admin-page-title">All Articles</h1>
          <p className="muted" style={{ fontSize: "0.9rem" }}>
            {posts.length} total · {posts.filter((p) => p.status === "PUBLISHED").length} published
          </p>
        </div>
        <Link to="/admin/articles/new" className="btn-primary">
          + Create Article
        </Link>
      </div>

      <div className="admin-filters">
        <input
          type="search"
          className="field-input"
          placeholder="Search title, slug, or excerpt..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search articles"
        />

        <select
          className="field-input"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-label="Filter by category"
        >
          <option value="ALL">All Categories</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <select
          className="field-input"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by status"
        >
          <option value="ALL">All Statuses</option>
          <option value="PUBLISHED">Published</option>
          <option value="DRAFT">Draft</option>
        </select>
      </div>

      {error && (
        <div className="form-feedback is-error" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <p className="muted">Loading articles...</p>
      ) : filtered.length === 0 ? (
        <div className="admin-panel">
          <p className="muted">No matching articles found.</p>
        </div>
      ) : (
        <div className="admin-article-list">
          {filtered.map((post) => (
            <div key={post.id} className="admin-article-row">
              <div className="admin-article-info">
                <div className="admin-article-meta">
                  <span className={`status-badge ${post.status === "PUBLISHED" ? "is-pub" : ""}`}>
                    {post.status}
                  </span>
                  <span>{post.category}</span>
                  <span>Updated {formatDate(post.updated_at)}</span>
                </div>
                <Link to={`/admin/articles/${post.id}`} className="admin-article-title">
                  {post.title}
                </Link>
                <div className="mono muted" style={{ fontSize: "0.75rem" }}>
                  /field-notes/{post.slug}
                </div>
              </div>

              <div className="admin-article-actions">
                <Link to={`/admin/articles/${post.id}`} className="rte-btn">
                  Edit
                </Link>
                <button
                  type="button"
                  className="rte-btn"
                  disabled={busyId === post.id}
                  onClick={() => handleToggleStatus(post)}
                >
                  {post.status === "PUBLISHED" ? "Unpublish" : "Publish"}
                </button>
                {post.status === "PUBLISHED" && (
                  <Link
                    to={`/field-notes/${post.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="rte-btn"
                  >
                    View ↗
                  </Link>
                )}
                <button
                  type="button"
                  className="rte-btn"
                  onClick={() => handleExportMarkdown(post)}
                >
                  .md
                </button>
                <button
                  type="button"
                  className="rte-btn is-danger"
                  disabled={busyId === post.id}
                  onClick={() => handleDelete(post)}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
