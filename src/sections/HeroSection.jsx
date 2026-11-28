import { Link } from "react-router-dom";
import profilePhoto from "../assets/profile-photo.jpg";

export default function HeroSection() {
  return (
    <section className="hero" aria-labelledby="hero-heading">
      <div className="hero-backdrop" aria-hidden="true">
        <svg viewBox="0 0 1440 240" preserveAspectRatio="none">
          <path
            d="M0,240 L0,185 L180,150 L360,175 L540,115 L720,145 L910,75 L1090,130 L1270,95 L1440,140 L1440,240 Z"
            fill="var(--ridge-1)"
          />
          <path
            d="M0,240 L0,205 L240,180 L480,198 L710,152 L960,182 L1190,142 L1440,178 L1440,240 Z"
            fill="var(--ridge-2)"
          />
        </svg>
      </div>

      <div className="container hero-inner">
        <div className="hero-grid">
          <div className="hero-left">
            <div className="hero-intro">
              <div className="hero-kicker">
                <span>Hi, I&apos;m Mohasin Khan</span>
                <span className="hero-kicker-rule" aria-hidden="true" />
              </div>

              <h1 id="hero-heading" className="hero-title">
                BUILDING <span className="hero-title-muted">SOFTWARE.</span>
                <br />
                AUTOMATING <span className="em-serif-display">INFRASTRUCTURE.</span>
              </h1>

              <p className="hero-sub">Full-Stack Development · Cloud · DevOps</p>
            </div>

            <div className="hero-actions">
              <a href="#work" className="btn-secondary">
                Explore My Work →
              </a>
              <Link to="/notes" className="text-link">
                Read Field Notes →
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
