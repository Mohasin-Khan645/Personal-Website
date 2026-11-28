import Reveal from "../components/Reveal.jsx";
import { site } from "../data/site.js";

export default function AboutSection() {
  return (
    <section id="about" className="section" aria-labelledby="about-heading">
      <div className="container">
        <div className="split-grid">
          <div className="section-kicker">
            <span className="section-kicker-num">01</span>
            <span>ABOUT</span>
          </div>

          <Reveal>
            <div className="about-body">
              <h2 id="about-heading" className="about-lead">
                I build software and the <span className="em-serif">infrastructure</span> behind
                it.
              </h2>

              <p className="about-text">
                I am a Computer Science student who likes working in the space between application
                code and the cloud environment that runs it. Writing a React interface or an
                Express API is only half the job; the other half is packaging it with Docker,
                describing the network with Terraform, and watching what happens when a health
                check or deployment pipeline actually tests your assumptions.
              </p>

              <p className="about-text">
                Most of what I know comes from building real systems, breaking them on purpose,
                reading the logs, and fixing the root cause rather than restarting the server and
                hoping it stays up.
              </p>

              <div className="about-facts">
                <div>
                  <div className="about-fact-label">Discipline</div>
                  <div className="about-fact-value">Computer Science</div>
                </div>
                <div>
                  <div className="about-fact-label">Direction</div>
                  <div className="about-fact-value">Cloud, DevOps &amp; Full-Stack</div>
                </div>
                <div>
                  <div className="about-fact-label">Location</div>
                  <div className="about-fact-value">{site.location}</div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
