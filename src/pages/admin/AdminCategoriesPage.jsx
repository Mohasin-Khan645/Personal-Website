import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { mergeCategories } from "../../lib/categories.js";
import { fetchAdminPosts } from "../../lib/postsApi.js";

export default function AdminCategoriesPage() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    document.title = "Categories — Field Notes CMS";
    fetchAdminPosts()
      .then(setPosts)
      .catch((err) => setError(err?.message || "Failed to load categories."))
      .finally(() => setLoading(false));
  }, []);

  const rows = useMemo(() => {
    const categories = mergeCategories(posts);
    return categories.map((cat) => {
      const matching = posts.filter((p) => p.category === cat);
      return {
        name: cat,
        total: matching.length,
        published: matching.filter((p) => p.status === "PUBLISHED").length,
        drafts: matching.filter((p) => p.status === "DRAFT").length,
      };
    });
  }, [posts]);

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h1 className="admin-page-title">Categories</h1>
          <p className="muted" style={{ fontSize: "0.9rem" }}>
            Supported engineering topics and live article counts.
          </p>
        </div>
      </div>

      {error && (
        <div className="form-feedback is-error" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <p className="muted">Loading categories...</p>
      ) : (
        <div className="admin-article-list">
          {rows.map((row) => (
            <div key={row.name} className="admin-article-row">
              <div>
                <div className="admin-article-title">{row.name}</div>
                <div className="mono muted" style={{ fontSize: "0.75rem" }}>
                  {row.total} total · {row.published} published · {row.drafts} drafts
                </div>
              </div>
              <Link
                to={`/admin/articles?category=${encodeURIComponent(row.name)}`}
                className="rte-btn"
              >
                Filter Articles →
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
