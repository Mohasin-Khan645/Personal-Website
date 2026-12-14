import { useEffect } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import Figure from "../components/Figures.jsx";
import { getProject } from "../data/projects.js";
import { getNote } from "../data/notes.js";
import { site } from "../data/site.js";
import { applyPageMetadata } from "../lib/pageMetadata.js";

export default function ProjectPage() {
  const { slug } = useParams();
  const project = getProject(slug);

  useEffect(() => {
    if (!project) return;
    return applyPageMetadata({
      title: `${project.title} — Mohasin Khan`,
      description: project.lede,
      url: `${site.url.replace(/\/+$/, "")}/work/${encodeURIComponent(project.slug)}`,
    });
  }, [project]);

  if (!project) {
    return <Navigate to="/" replace />;
  }

  const relatedNote = project.note ? getNote(project.note) : null;

  return (
    <article className="detail-page">
      <div className="container">
        <Link to="/#work" className="back-link">
          ← Back to Selected Work
        </Link>

        <header className="detail-header">
          <div className="detail-meta">
            <span className="detail-meta-accent">CASE STUDY {project.n}</span>
            <span>{project.stack.join(" · ")}</span>
          </div>

          <h1 className="detail-title">{project.title}</h1>
          <p className="detail-lede">{project.lede}</p>

          <div className="detail-links">
            {project.repo && (
              <a href={project.repo} target="_blank" rel="noreferrer" className="text-link">
                View Source Repository ↗
              </a>
            )}
            {relatedNote && (
              <Link to={`/notes/${relatedNote.slug}`} className="text-link">
                Related Field Note ({relatedNote.number}) →
              </Link>
            )}
          </div>
        </header>

        <div className="article-body">
          {project.sections.map((section) => (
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
            </section>
          ))}
        </div>

        <section className="learned-box" aria-labelledby="learned-heading">
          <h2 id="learned-heading" className="learned-title">
            What I Learned
          </h2>
          <ol className="learned-list">
            {project.learned.map((item, idx) => (
              <li key={idx} className="learned-item">
                <span className="learned-num">{String(idx + 1).padStart(2, "0")}</span>
                <span>{item}</span>
              </li>
            ))}
          </ol>
        </section>

        <div className="related-block">
          <Link to="/#work" className="text-link">
            ← Return to Selected Work
          </Link>
        </div>
      </div>
    </article>
  );
}
