import { Link } from "react-router-dom";
import profilePhoto from "../assets/profile-photo.jpg";
import { site } from "../data/site.js";

export default function HeroSection() {
  return (
    <section className="hero" aria-labelledby="hero-heading">
      <div className="container">
        <div className="hero-grid">
          <div className="hero-left">
            <div className="hero-intro">
              <div className="hero-kicker">
                <span>MOHASIN KHAN</span>
                <span className="hero-kicker-rule" aria-hidden="true" />
              </div>

              <p className="hero-role-line">FULL-STACK DEVELOPER · CLOUD · DEVOPS</p>

              <h1 id="hero-heading" className="hero-title">
                Building software and the{" "}
                <span className="em-serif-display">infrastructure</span> behind it.
              </h1>

              <p className="hero-sub">
                Computer Science student building full-stack web applications, containerized
                services, cloud infrastructure, and automated deployment pipelines designed for
                real-world reliability.
              </p>
            </div>

            <div className="hero-actions">
              <a href="#work" className="text-link">
                Explore Work →
              </a>
              <a href={site.github} target="_blank" rel="noreferrer" className="text-link">
                GitHub →
              </a>
              <a href={site.linkedin} target="_blank" rel="noreferrer" className="text-link">
                LinkedIn →
              </a>
              <Link to="/resume" className="text-link">
                Resume →
              </Link>
            </div>
          </div>

          <div className="hero-right">
            <div className="hero-portrait-block">
              <figure className="hero-portrait-frame">
                <img
                  src={profilePhoto}
                  alt="Mohammad Mohasin Khan"
                  className="hero-portrait-img"
                  loading="eager"
                  decoding="async"
                />
              </figure>
              <div className="hero-identity-meta">
                <div className="hero-identity-name">MOHASIN KHAN</div>
                <div className="hero-identity-role">Full-Stack Developer · Cloud · DevOps</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
