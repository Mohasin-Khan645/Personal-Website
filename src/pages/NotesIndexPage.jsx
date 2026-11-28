import { useEffect } from "react";
import { Link } from "react-router-dom";
import { notes } from "../data/notes.js";

export default function NotesIndexPage() {
  useEffect(() => {
    document.title = "Field Notes — Mohasin Khan";
  }, []);

  return (
    <section className="detail-page" aria-labelledby="notes-index-heading">
      <div className="container">
        <Link to="/" className="back-link">
          ← Back to Portfolio
        </Link>

        <header className="detail-header">
          <div className="detail-meta">
            <span className="detail-meta-accent">FIELD NOTES</span>
            <span>{notes.length} ENTRIES</span>
          </div>
          <h1 id="notes-index-heading" className="detail-title">
            Engineering <span className="em-serif">notes</span> from real failures.
          </h1>
          <p className="detail-lede">
            Practical notes written after breaking deployments, health checks, containers, and
            Terraform configurations.
          </p>
        </header>

        <div className="notes-list">
          {notes.map((note) => (
            <Link key={note.slug} to={`/notes/${note.slug}`} className="note-row">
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
                Read →
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
