import { Link } from "react-router-dom";
import Reveal from "../components/Reveal.jsx";
import { notes } from "../data/notes.js";

export default function NotesSection() {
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
          <div className="notes-list">
            {notes.map((note) => (
              <Link key={note.slug} to={`/notes/${note.slug}`} className="note-row">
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
        </Reveal>
      </div>
    </section>
  );
}
