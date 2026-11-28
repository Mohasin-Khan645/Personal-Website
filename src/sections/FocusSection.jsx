import Reveal from "../components/Reveal.jsx";
import { focus } from "../data/site.js";

export default function FocusSection() {
  return (
    <section id="focus" className="section" aria-labelledby="focus-heading">
      <div className="container">
        <div className="section-head">
          <div className="section-kicker">
            <span className="section-kicker-num">02</span>
            <span>FOCUS</span>
          </div>
          <div>
            <h2 id="focus-heading" className="section-title">
              Where I spend my <span className="em-serif">engineering</span> time.
            </h2>
          </div>
        </div>

        <Reveal>
          <ul className="focus-list">
            {focus.map((item) => (
              <li key={item.n} className="focus-item">
                <span className="focus-num">{item.n}</span>
                <h3 className="focus-title">{item.title}</h3>
                <p className="focus-text">{item.text}</p>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
