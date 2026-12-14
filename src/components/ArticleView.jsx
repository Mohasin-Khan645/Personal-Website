import { Link } from "react-router-dom";
import TiptapRenderer from "../lib/tiptapRenderer.jsx";
import { extractHeadings, sanitizeArticleUrl } from "../lib/tiptapUtils.js";

function formatDate(iso) {
  if (!iso) return "Draft";
  try {
    return new Date(iso).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return "";
  }
}

export default function ArticleView({
  post,
  isPreview = false,
  prevPost = null,
  nextPost = null,
  relatedPosts = [],
  basePath = "/field-notes",
}) {
  if (!post) return null;

  const headings = extractHeadings(post.content);
  const tags = Array.isArray(post.tags) ? post.tags : [];
  const coverImage = sanitizeArticleUrl(post.cover_image, { image: true });

  return (
    <article className="detail-page">
      <div className="container">
        {!isPreview && (
          <Link to={basePath} className="back-link">
            ← Back to Field Notes
          </Link>
        )}

        <header className="detail-header">
          <div className="detail-meta">
            <span className="detail-meta-accent">{post.category || "Field Notes"}</span>
            <span>{formatDate(post.published_at || post.created_at)}</span>
            <span>{post.reading_time || 1} MIN READ</span>
            {isPreview && <span className="detail-meta-accent">PREVIEW · {post.status}</span>}
          </div>

          <h1 className="detail-title">{post.title || "Untitled Article"}</h1>
          {post.excerpt && <p className="detail-lede">{post.excerpt}</p>}

          {tags.length > 0 && (
            <div className="article-tags" aria-label="Tags">
              {tags.map((tag) => (
                <span key={tag} className="article-tag">
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </header>

        {coverImage && (
          <figure className="article-cover">
            <img src={coverImage} alt={post.title || "Article cover"} loading="lazy" />
          </figure>
        )}

        <div className="article-layout">
          {headings.length >= 2 && (
            <aside className="article-toc" aria-label="Table of contents">
              <div className="article-toc-title">CONTENTS</div>
              <ul className="article-toc-list">
                {headings.map((h) => (
                  <li key={h.id} className={`toc-level-${h.level}`}>
                    <a href={`#${h.id}`}>{h.text}</a>
                  </li>
                ))}
              </ul>
            </aside>
          )}

          <div className="article-body">
            <TiptapRenderer doc={post.content} />
          </div>
        </div>

        {!isPreview && (prevPost || nextPost) && (
          <nav className="article-pager" aria-label="Article navigation">
            <div>
              {prevPost && (
                <Link to={`${basePath}/${prevPost.slug}`} className="article-pager-link">
                  <span className="mono muted" style={{ fontSize: "0.7rem" }}>
                    ← PREVIOUS
                  </span>
                  <span>{prevPost.title}</span>
                </Link>
              )}
            </div>
            <div style={{ textAlign: "right" }}>
              {nextPost && (
                <Link to={`${basePath}/${nextPost.slug}`} className="article-pager-link">
                  <span className="mono muted" style={{ fontSize: "0.7rem" }}>
                    NEXT →
                  </span>
                  <span>{nextPost.title}</span>
                </Link>
              )}
            </div>
          </nav>
        )}

        {!isPreview && relatedPosts.length > 0 && (
          <section className="related-block" aria-labelledby="related-notes-heading">
            <h2 id="related-notes-heading" className="related-heading">
              Related Field Notes
            </h2>
            <div className="notes-list">
              {relatedPosts.map((item) => (
                <Link key={item.id} to={`${basePath}/${item.slug}`} className="note-row">
                  <span className="note-row-num">
                    {formatDate(item.published_at || item.created_at)}
                  </span>
                  <h3 className="note-row-title">{item.title}</h3>
                  <div className="note-row-meta">
                    <span className="note-row-topic">
                      {item.category} · {item.reading_time || 1} min read
                    </span>
                    <p className="note-row-intro">{item.excerpt}</p>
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
