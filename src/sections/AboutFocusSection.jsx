import { Link } from "react-router-dom";
import CurrentlyBuildingCard from "../components/CurrentlyBuildingCard.jsx";
import Reveal from "../components/Reveal.jsx";
import { focus } from "../data/site.js";

export default function AboutFocusSection() {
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
                  I&apos;m Mohasin Khan, a Computer Science student interested in building reliable
                  software and the infrastructure behind it.
                </p>
                <p className="about-text">
                  My work sits between application development and cloud engineering — from
                  building full-stack applications to deploying them with AWS, Docker, Terraform,
                  and CI/CD.
                </p>
                <p className="about-text">
                  I learn primarily by building things that actually need to work.
                </p>
                <div style={{ marginTop: "0.5rem" }}>
                  <Link to="/resume" className="text-link">
                    VIEW RESUME →
                  </Link>
                </div>
              </div>
            </div>

            <div>
              <h2 className="panel-kicker">CURRENTLY BUILDING</h2>
              <CurrentlyBuildingCard />
            </div>
          </div>

          <div className="focus-band">
            <h2 className="panel-kicker">FOCUS</h2>
            <ul className="focus-inline-grid">
              {focus.map((item) => (
                <li key={item.n} className="focus-compact-item">
                  <span className="focus-compact-num">{item.n}</span>
                  <span className="focus-compact-title">{item.title}</span>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
