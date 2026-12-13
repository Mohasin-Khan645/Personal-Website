import { useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import ArticleView from "../components/ArticleView.jsx";
import Figure from "../components/Figures.jsx";
import { getNote, relatedNotes as staticRelatedNotes } from "../data/notes.js";
import { fetchPublishedPostBySlug, fetchPublishedPosts } from "../lib/postsApi.js";
import { isSupabaseConfigured } from "../lib/supabase.js";

function updateMetaTag(selector, attrName, attrVal, content) {
  let el = document.querySelector(selector);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attrName, attrVal);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

export default function NotePage() {
  const { slug } = useParams();
  const [post, setPost] = useState(null);
  const [allPosts, setAllPosts] = useState([]);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured) return;

    let active = true;
    setLoading(true);
    setNotFound(false);

    Promise.all([fetchPublishedPostBySlug(slug), fetchPublishedPosts()])
      .then(([found, list]) => {
        if (!active) return;
        if (!found) {
          setNotFound(true);
          setPost(null);
        } else {
          setPost(found);
          setAllPosts(list);
        }
      })
      .catch(() => {
        if (active) setNotFound(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  // Dynamic SEO metadata for published DB post
  useEffect(() => {
    if (!isSupabaseConfigured || !post) return;
    const title = post.seo_title || `${post.title} — Field Notes · Mohasin Khan`;
    const desc = post.seo_description || post.excerpt || "";
    document.title = title;
    if (desc) {
      updateMetaTag('meta[name="description"]', "name", "description", desc);
      updateMetaTag('meta[property="og:description"]', "property", "og:description", desc);
      updateMetaTag('meta[name="twitter:description"]', "name", "twitter:description", desc);
    }
    updateMetaTag('meta[property="og:title"]', "property", "og:title", title);
    updateMetaTag('meta[name="twitter:title"]', "name", "twitter:title", title);
  }, [post]);

  // Fallback for static pre-Supabase mode
  const staticNote = !isSupabaseConfigured ? getNote(slug) : null;
  useEffect(() => {
    if (staticNote) {
      document.title = `${staticNote.title.join(" ")} — Field Notes · Mohasin Khan`;
    }
  }, [staticNote]);

  if (isSupabaseConfigured) {
    if (loading) {
      return (
        <div className="detail-page">
          <div className="container">
            <p className="muted">Loading article...</p>
          </div>
        </div>
      );
    }

    if (notFound || !post) {
      return (
        <div className="detail-page">
          <div className="container">
            <Link to="/field-notes" className="back-link">
              ← Back to Field Notes
            </Link>
            <h1 className="detail-title">Article not available</h1>
            <p className="detail-lede">
              This field note either does not exist or is not currently published.
            </p>
          </div>
        </div>
      );
    }

    const idx = allPosts.findIndex((p) => p.slug === post.slug);
    const prevPost = idx > 0 ? allPosts[idx - 1] : null;
    const nextPost = idx >= 0 && idx < allPosts.length - 1 ? allPosts[idx + 1] : null;
    const relatedPosts = allPosts
      .filter((p) => p.slug !== post.slug)
      .sort((a, b) => Number(b.category === post.category) - Number(a.category === post.category))
      .slice(0, 2);

    const jsonLd = {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: post.title,
      description: post.seo_description || post.excerpt,
      datePublished: post.published_at || post.created_at,
      dateModified: post.updated_at,
      author: {
        "@type": "Person",
        name: "Mohammad Mohasin Khan",
      },
      ...(post.cover_image ? { image: post.cover_image } : {}),
    };

    return (
      <>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <ArticleView
          post={post}
          prevPost={prevPost}
          nextPost={nextPost}
          relatedPosts={relatedPosts}
          basePath="/field-notes"
        />
      </>
    );
  }

  if (!staticNote) {
    return <Navigate to="/field-notes" replace />;
  }

  const related = staticRelatedNotes(staticNote.slug, 2);

  return (
    <article className="detail-page">
      <div className="container">
        <Link to="/field-notes" className="back-link">
          ← Back to Field Notes
        </Link>

        <header className="detail-header">
          <div className="detail-meta">
            <span className="detail-meta-accent">NOTE {staticNote.number}</span>
            <span>{staticNote.topic}</span>
            <span>{staticNote.minutes} MIN READ</span>
          </div>

          <h1 className="detail-title">
            {staticNote.title[0]}
            <br />
            {staticNote.title[1]}
          </h1>
          <p className="detail-lede">{staticNote.intro}</p>
        </header>

        <div className="article-body">
          {staticNote.sections.map((section) => (
            <section key={section.label} className="article-section">
              <h2 className="article-section-label">{section.label}</h2>
              {section.paragraphs.map((text, i) => (
                <p key={i}>{text}</p>
              ))}

              {section.figure && (
                <div style={{ marginTop: "0.75rem" }}>
                  <Figure name={section.figure} />
                </div>
              )}

              {section.code && (
                <div className="code-block">
                  {section.code.caption && (
                    <div className="code-block-caption">{section.code.caption}</div>
                  )}
                  <pre>
                    <code>{section.code.text}</code>
                  </pre>
                </div>
              )}
            </section>
          ))}
        </div>

        <section className="learned-box" aria-labelledby="note-learned-heading">
          <h2 id="note-learned-heading" className="learned-title">
            What I Learned
          </h2>
          <ol className="learned-list">
            {staticNote.learned.map((item, i) => (
              <li key={i} className="learned-item">
                <span className="learned-num">{String(i + 1).padStart(2, "0")}</span>
                <span>{item}</span>
              </li>
            ))}
          </ol>
        </section>

        {related.length > 0 && (
          <section className="related-block" aria-labelledby="related-notes-heading">
            <h2 id="related-notes-heading" className="related-heading">
              Related Field Notes
            </h2>
            <div className="notes-list">
              {related.map((item) => (
                <Link key={item.slug} to={`/field-notes/${item.slug}`} className="note-row">
                  <span className="note-row-num">{item.number}</span>
                  <h3 className="note-row-title">
                    {item.title[0]}
                    <br />
                    {item.title[1]}
                  </h3>
                  <div className="note-row-meta">
                    <span className="note-row-topic">
                      {item.topic} · {item.minutes} min read
                    </span>
                    <p className="note-row-intro">{item.intro}</p>
                  </div>
                  <span className="note-row-action" aria-hidden="true">
                    READ →
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </article>
  );
}
