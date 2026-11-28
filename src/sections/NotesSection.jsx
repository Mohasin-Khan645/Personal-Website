import { Link } from "react-router-dom";
import Reveal from "../components/Reveal.jsx";
import { notes } from "../data/notes.js";

export default function NotesSection() {
  return (
    <section id="notes" className="section" aria-labelledby="notes-heading">
      <div className="container">
        <div className="section-head">
          <div className="section-kicker">
            <span className="section-kicker-num">04</span>
            <span>FIELD NOTES</span>
          </div>
          <div>
            <h2 id="notes-heading" className="section-title">
              Notes from <span className="em-serif">breaking</span> things in the cloud.
            </h2>
            <p className="section-intro">
              Short engineering write-ups following a simple path: problem, attempt, failure,
              investigation, fix, and what stuck afterward.
            </p>
          </div>
        </div>

        <Reveal>
          <div className="notes-list">
            {notes.map((note) => (
              <Link key={note.slug} to={`/notes/${note.slug}`} className="note-row">
                <span className="note-row-num">{note.number}</span>
                <h3 className="note-row-title">
                  {note.title[0]}
                  <br />
                  {note.title[1]}
                </h3>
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
        </Reveal>
      </div>
    </section>
  );
}
