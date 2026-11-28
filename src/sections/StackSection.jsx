import Reveal from "../components/Reveal.jsx";
import { stack } from "../data/site.js";

export default function StackSection() {
  return (
    <section id="stack" className="section" aria-labelledby="stack-heading">
      <div className="container">
        <div className="section-head">
          <div className="section-kicker">
            <span className="section-kicker-num">06</span>
            <span>STACK</span>
          </div>
          <div>
            <h2 id="stack-heading" className="section-title">
              Tools I actually <span className="em-serif">use</span> to build and ship.
            </h2>
          </div>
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
