import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Reveal from "../components/Reveal.jsx";
import { notes as staticNotes } from "../data/notes.js";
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

export default function NotesSection() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isSupabaseConfigured) return;

    let active = true;
    fetchPublishedPosts({ limit: 6 })
      .then((data) => {
        if (active) setPosts(data);
      })
      .catch((err) => {
        if (active) setError(err?.message || "Could not load field notes.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <section id="notes" className="section" aria-labelledby="notes-heading">
      <div className="container">
        <div className="doc-section-head">
          <h2 id="notes-heading" className="panel-kicker">
            FIELD NOTES
          </h2>
          <div>
            <h3 className="doc-heading">NOTES FROM BREAKING THINGS IN THE CLOUD.</h3>
            <p className="doc-section-sub">
              Short engineering write-ups about building systems, deployment failures,
              infrastructure decisions, automation, and lessons learned.
            </p>
          </div>
        </div>

        <Reveal>
          {isSupabaseConfigured ? (
            loading ? (
              <p className="muted">Loading field notes...</p>
            ) : error ? (
              <p className="muted">{error}</p>
            ) : posts.length === 0 ? (
              <p className="muted">No published field notes yet.</p>
            ) : (
              <div className="notes-list">
                {posts.map((post, idx) => (
                  <Link key={post.id} to={`/field-notes/${post.slug}`} className="note-row">
                    <span className="note-row-num">{String(idx + 1).padStart(3, "0")}</span>
                    <h4 className="note-row-title">{post.title}</h4>
                    <div className="note-row-meta">
                      <span className="note-row-topic">
                        {post.category} · {post.reading_time || 1} min read
                        {post.published_at ? ` · ${formatShortDate(post.published_at)}` : ""}
                      </span>
                      <p className="note-row-intro">{post.excerpt}</p>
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
              {staticNotes.map((note) => (
                <Link key={note.slug} to={`/field-notes/${note.slug}`} className="note-row">
                  <span className="note-row-num">{note.number}</span>
                  <h4 className="note-row-title">
                    {note.title[0]} {note.title[1]}
                  </h4>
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

          <div style={{ marginTop: "1.5rem" }}>
            <Link to="/field-notes" className="text-link">
              View All Field Notes →
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
