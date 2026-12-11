import Reveal from "../components/Reveal.jsx";
import { otherProjects } from "../data/projects.js";

export default function OtherWorkSection() {
  return (
    <section id="other-work" className="section" aria-labelledby="other-work-heading">
      <div className="container">
        <div className="doc-section-head">
          <h2 id="other-work-heading" className="panel-kicker">
            OTHER WORK
          </h2>
          <p className="doc-section-sub">
            Additional full-stack and security-focused systems from earlier coursework and builds.
          </p>
        </div>

        <Reveal>
          <ul className="other-work-list">
            {otherProjects.map((item) => (
              <li key={item.n} className="other-work-row">
                <span className="other-work-num">{item.n}</span>
                <span className="other-work-title">{item.title.toUpperCase()}</span>
                <span className="other-work-desc">{item.description}</span>
                <span className="other-work-stack">{item.stack.join(" · ")}</span>
                {item.repo && (
                  <a
                    href={item.repo}
                    target="_blank"
                    rel="noreferrer"
                    className="text-link other-work-link"
                  >
                    GitHub →
                  </a>
                )}
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
