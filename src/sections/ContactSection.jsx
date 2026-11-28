import ContactForm from "../components/ContactForm.jsx";
import Reveal from "../components/Reveal.jsx";
import { site } from "../data/site.js";

export default function ContactSection() {
  const email = import.meta.env.VITE_CONTACT_EMAIL || site.email;

  return (
    <section id="contact" className="section" aria-labelledby="contact-heading">
      <div className="container">
        <Reveal>
          <div className="contact-grid">
            <div>
              <h2 id="contact-heading" className="contact-headline">
                LET&apos;S BUILD SOMETHING.
              </h2>
              <p className="section-intro">
                Have a project, internship opportunity, or interesting engineering problem?
              </p>

              <div className="contact-links">
                <a href={site.github} target="_blank" rel="noreferrer" className="text-link">
                  GitHub ↗
                </a>
                <a href={site.linkedin} target="_blank" rel="noreferrer" className="text-link">
                  LinkedIn ↗
                </a>
                <a href={`mailto:${email}`} className="text-link">
                  Email ↗
                </a>
              </div>
            </div>

            <ContactForm />
          </div>
        </Reveal>
      </div>
    </section>
  );
}
