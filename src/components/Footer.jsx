import { site } from "../data/site.js";

export default function Footer() {
  function scrollToTop() {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div>
          <span style={{ color: "var(--text)" }}>MOHASIN KHAN</span>
          <span> · {site.role.replace("Aspiring ", "")}</span>
        </div>
        <div className="footer-right">
          <span>© 2026 Mohasin Khan. Built with curiosity.</span>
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
