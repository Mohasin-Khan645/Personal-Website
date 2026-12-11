import { Link } from "react-router-dom";
import Figure from "../components/Figures.jsx";
import Reveal from "../components/Reveal.jsx";
import { projects } from "../data/projects.js";

export default function WorkSection() {
  return (
    <section id="work" className="section" aria-labelledby="work-heading">
      <div className="container">
        <div className="doc-section-head">
          <h2 id="work-heading" className="panel-kicker">
            FEATURED PROJECTS
          </h2>
          <p className="doc-section-sub">
            Systems built to connect application code with cloud infrastructure, automation, and
            failure recovery.
          </p>
        </div>

        <div className="projects-list">
          {projects.map((project) => (
            <Reveal key={project.slug}>
              <article className="project-entry">
                <div className="project-grid">
                  <div className="project-copy">
                    <div className="project-num">{project.n}</div>
                    <h3 className="project-title">{project.title.toUpperCase()}</h3>
                    <p className="project-lede">{project.lede}</p>

                    <p className="project-tech-line" aria-label="Technologies used">
                      {project.stack.join(" · ")}
                    </p>

                    <div className="project-actions">
                      {project.repo && (
                        <a
                          href={project.repo}
                          target="_blank"
                          rel="noreferrer"
                          className="text-link"
                        >
                          GitHub →
                        </a>
                      )}
                      <Link to={`/work/${project.slug}`} className="text-link">
                        Case Study →
                      </Link>
                    </div>
                  </div>

                  <div className="project-visual">
                    <Figure name={project.figure} />
                  </div>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
