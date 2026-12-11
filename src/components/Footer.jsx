import { site } from "../data/site.js";

export default function Footer() {
  const email = import.meta.env.VITE_CONTACT_EMAIL || site.email;

  function scrollToTop() {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div>
          <span style={{ color: "var(--text)" }}>MOHASIN KHAN</span>
          <span> · Full-Stack Developer · Cloud · DevOps</span>
        </div>
        <div className="footer-right">
          <div className="footer-links">
            <a href={site.github} target="_blank" rel="noreferrer">
              GitHub
            </a>
            <a href={site.linkedin} target="_blank" rel="noreferrer">
              LinkedIn
            </a>
            <a href={`mailto:${email}`}>Email</a>
          </div>
          <span>© 2026 Mohasin Khan</span>
          <button
            type="button"
            className="footer-top-btn"
            onClick={scrollToTop}
            aria-label="Scroll to top"
          >
            ↑
          </button>
        </div>
      </div>
    </footer>
  );
}
