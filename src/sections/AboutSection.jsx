import { Link } from "react-router-dom";
import Reveal from "../components/Reveal.jsx";

const INTERESTS = [
  "Full-Stack Development",
  "Cloud Infrastructure",
  "DevOps",
  "CI/CD",
  "Automation",
  "System Reliability",
];

export default function AboutSection() {
  return (
    <section id="about" className="section" aria-labelledby="about-heading">
      <div className="container">
        <Reveal>
          <div className="about-focus-grid">
            <div>
              <h2 id="about-heading" className="panel-kicker">
                ABOUT
              </h2>
              <div className="about-body">
                <p className="about-text">
                  I am Mohammad Mohasin Khan, a Computer Science student focused on Full-Stack
                  Development, Cloud, and DevOps.
                </p>
                <p className="about-text">
                  I build web applications and the infrastructure required to run them reliably —
                  connecting application code, containers, CI/CD workflows, and cloud monitoring.
                </p>
                <div style={{ marginTop: "0.4rem" }}>
                  <Link to="/resume" className="text-link">
                    VIEW RESUME →
                  </Link>
                </div>
              </div>
            </div>

            <div>
              <h2 className="panel-kicker">FOCUS &amp; INTERESTS</h2>
              <ul className="focus-compact-list">
                {INTERESTS.map((item, idx) => (
                  <li key={item} className="focus-compact-item">
                    <span className="focus-compact-num">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="focus-compact-title">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
