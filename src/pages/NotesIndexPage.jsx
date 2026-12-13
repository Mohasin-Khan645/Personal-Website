import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { notes as staticNotes } from "../data/notes.js";
import { mergeCategories } from "../lib/categories.js";
import { fetchPublishedPosts } from "../lib/postsApi.js";
import { isSupabaseConfigured } from "../lib/supabase.js";

function formatShortDate(iso) {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return "";
  }
}

export default function NotesIndexPage() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("ALL");

  useEffect(() => {
    document.title = "Field Notes — Mohasin Khan";
    if (!isSupabaseConfigured) return;

    let active = true;
    fetchPublishedPosts()
      .then((data) => {
        if (active) setPosts(data);
      })
      .catch((err) => {
        if (active) setError(err?.message || "Failed to load field notes.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(() => {
    if (!isSupabaseConfigured) {
      return ["ALL", ...new Set(staticNotes.map((n) => n.topic))];
    }
    return ["ALL", ...mergeCategories(posts)];
  }, [posts]);

  const filteredSupabase = useMemo(() => {
    const q = search.trim().toLowerCase();
    return posts.filter((post) => {
      if (category !== "ALL" && post.category !== category) return false;
      if (q) {
        const hay = `${post.title} ${post.excerpt || ""} ${(post.tags || []).join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [posts, category, search]);

  const filteredStatic = useMemo(() => {
    const q = search.trim().toLowerCase();
    return staticNotes.filter((note) => {
      if (category !== "ALL" && note.topic !== category) return false;
      if (q) {
        const hay = `${note.title.join(" ")} ${note.intro} ${note.topic}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [category, search]);

  const count = isSupabaseConfigured ? filteredSupabase.length : filteredStatic.length;

  return (
    <section className="detail-page" aria-labelledby="notes-index-heading">
      <div className="container">
        <Link to="/" className="back-link">
          ← Back to Portfolio
        </Link>

        <header className="detail-header">
          <div className="detail-meta">
            <span className="detail-meta-accent">FIELD NOTES</span>
            <span>{count} PUBLISHED</span>
          </div>
          <h1 id="notes-index-heading" className="detail-title">
            Engineering <span className="em-serif">notes</span> from real systems.
          </h1>
          <p className="detail-lede">
            Technical write-ups on cloud infrastructure, deployment pipelines, containers,
            troubleshooting, and lessons learned.
          </p>

          <div className="notes-controls">
            <input
              type="search"
              className="field-input"
              placeholder="Search notes by title, keyword, or tag..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search field notes"
            />
            <div className="notes-category-bar" role="tablist" aria-label="Filter by category">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={category === cat}
                  className={`notes-cat-btn ${category === cat ? "is-active" : ""}`.trim()}
                  onClick={() => setCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        </header>

        {isSupabaseConfigured ? (
          loading ? (
            <p className="muted">Loading field notes...</p>
          ) : error ? (
            <div className="form-feedback is-error" role="alert">
              {error}
            </div>
          ) : filteredSupabase.length === 0 ? (
            <p className="muted">No published articles match your filter.</p>
          ) : (
            <div className="notes-list">
              {filteredSupabase.map((post, idx) => (
                <Link key={post.id} to={`/field-notes/${post.slug}`} className="note-row">
                  <span className="note-row-num">{String(idx + 1).padStart(3, "0")}</span>
                  <div className="note-row-title-col">
                    {post.cover_image && (
                      <img
                        src={post.cover_image}
                        alt=""
                        className="note-row-thumb"
                        loading="lazy"
                      />
                    )}
                    <h2 className="note-row-title">{post.title}</h2>
                  </div>
                  <div className="note-row-meta">
                    <span className="note-row-topic">
                      {post.category} · {post.reading_time || 1} min read
                      {post.published_at ? ` · ${formatShortDate(post.published_at)}` : ""}
                    </span>
                    <p className="note-row-intro">{post.excerpt}</p>
                    {Array.isArray(post.tags) && post.tags.length > 0 && (
                      <div className="note-row-tags">
                        {post.tags.slice(0, 4).map((tag) => (
                          <span key={tag}>#{tag}</span>
                        ))}
                      </div>
                    )}
                  </div>
                  <span className="note-row-action" aria-hidden="true">
                    READ →
                  </span>
                </Link>
              ))}
            </div>
          )
        ) : (
          <div className="notes-list">
            {filteredStatic.map((note) => (
              <Link key={note.slug} to={`/field-notes/${note.slug}`} className="note-row">
                <span className="note-row-num">{note.number}</span>
                <h2 className="note-row-title">
                  {note.title[0]}
                  <br />
                  {note.title[1]}
                </h2>
                <div className="note-row-meta">
                  <span className="note-row-topic">
                    {note.topic} · {note.minutes} min read
                  </span>
                  <p className="note-row-intro">{note.intro}</p>
                </div>
                <span className="note-row-action" aria-hidden="true">
                  READ →
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
