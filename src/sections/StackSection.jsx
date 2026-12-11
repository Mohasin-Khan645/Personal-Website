import Reveal from "../components/Reveal.jsx";
import { stack } from "../data/site.js";

export default function StackSection() {
  return (
    <section id="stack" className="section" aria-labelledby="stack-heading">
      <div className="container">
        <div className="doc-section-head">
          <h2 id="stack-heading" className="panel-kicker">
            TECH STACK &amp; TOOLS
          </h2>
          <p className="doc-section-sub">
            Technologies and tools used across application development, cloud infrastructure, and
            delivery automation.
          </p>
        </div>

        <Reveal>
          <div className="stack-list">
            {stack.map((group) => (
              <div key={group.label} className="stack-row">
                <div className="stack-label">{group.label}</div>
                <div className="stack-items">
                  {group.items.map((item) => (
                    <span key={item}>{item}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
