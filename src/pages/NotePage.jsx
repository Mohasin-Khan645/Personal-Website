import { useEffect } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import Figure from "../components/Figures.jsx";
import { getNote, relatedNotes } from "../data/notes.js";

export default function NotePage() {
  const { slug } = useParams();
  const note = getNote(slug);

  useEffect(() => {
    if (note) {
      document.title = `${note.title.join(" ")} — Field Notes · Mohasin Khan`;
    }
  }, [note]);

  if (!note) {
    return <Navigate to="/notes" replace />;
  }

  const related = relatedNotes(note.slug, 2);

  return (
    <article className="detail-page">
      <div className="container">
        <Link to="/notes" className="back-link">
          ← Back to Field Notes
        </Link>

        <header className="detail-header">
          <div className="detail-meta">
            <span className="detail-meta-accent">NOTE {note.number}</span>
            <span>{note.topic}</span>
            <span>{note.minutes} MIN READ</span>
          </div>

          <h1 className="detail-title">
            {note.title[0]}
            <br />
            {note.title[1]}
          </h1>
          <p className="detail-lede">{note.intro}</p>
        </header>

        <div className="article-body">
          {note.sections.map((section) => (
            <section key={section.label} className="article-section">
              <h2 className="article-section-label">{section.label}</h2>
              {section.paragraphs.map((text, idx) => (
                <p key={idx}>{text}</p>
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
            {note.learned.map((item, idx) => (
              <li key={idx} className="learned-item">
                <span className="learned-num">{String(idx + 1).padStart(2, "0")}</span>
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
                <Link key={item.slug} to={`/notes/${item.slug}`} className="note-row">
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
                    Read →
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
