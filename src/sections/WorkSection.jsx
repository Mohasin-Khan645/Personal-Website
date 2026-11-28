import { Link } from "react-router-dom";
import Figure from "../components/Figures.jsx";
import Reveal from "../components/Reveal.jsx";
import { otherProjects, projects } from "../data/projects.js";

export default function WorkSection() {
  return (
    <section id="work" className="section" aria-labelledby="work-heading">
      <div className="container">
        <h2 id="work-heading" className="panel-kicker" style={{ marginBottom: "2rem" }}>
          SELECTED WORK
        </h2>

        <div className="projects-list">
          {projects.map((project, index) => {
            const isFlagship = index === 0;
            return (
              <Reveal key={project.slug}>
                <article className={`project-entry ${isFlagship ? "is-flagship" : ""}`.trim()}>
                  <div className="project-grid">
                    <div className="project-copy">
                      <h3 className="project-title">
                        <span className="project-num-inline">{project.n} — </span>
                        {project.title.toUpperCase()}
                      </h3>

                      <p className="project-lede">{project.lede}</p>

                      <div className="project-pills" aria-label="Technologies used">
                        {project.stack.slice(0, 6).map((tech) => (
                          <span key={tech} className="project-pill">
                            {tech}
                          </span>
                        ))}
                      </div>

                      <div className="project-actions">
                        <Link to={`/work/${project.slug}`} className="btn-secondary">
                          View Case Study →
                        </Link>
                        {project.repo && (
                          <a
                            href={project.repo}
                            target="_blank"
                            rel="noreferrer"
                            className="text-link"
                          >
                            GitHub ↗
                          </a>
                        )}
                      </div>
                    </div>

                    <div className="project-visual">
                      <Figure name={project.figure} />
                    </div>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>

        <Reveal>
          <div className="other-work">
            <h3 className="other-work-heading">OTHER WORK</h3>
            <ul className="other-work-list">
              {otherProjects.map((item) => (
                <li key={item.n} className="other-work-row">
                  <span className="other-work-num">{item.n}</span>
                  <span className="other-work-title">{item.title}</span>
                  <span className="other-work-desc">{item.description}</span>
                  <span className="other-work-stack">{item.stack.join(" · ")}</span>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
