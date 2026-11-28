import { useState } from "react";
import { site } from "../data/site.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ContactForm() {
  const [form, setForm] = useState({ name: "", email: "", message: "", botcheck: "" });
  const [status, setStatus] = useState({ type: "idle", message: "" });
  const accessKey = import.meta.env.VITE_WEB3FORMS_ACCESS_KEY?.trim();
  const targetEmail = (import.meta.env.VITE_CONTACT_EMAIL || site.email).trim();

  async function handleSubmit(e) {
    e.preventDefault();

    if (form.botcheck) return;

    const name = form.name.trim();
    const email = form.email.trim();
    const message = form.message.trim();

    if (name.length < 2) {
      setStatus({ type: "error", message: "Please enter your name (at least 2 characters)." });
      return;
    }

    if (!EMAIL_RE.test(email)) {
      setStatus({ type: "error", message: "Please enter a valid email address." });
      return;
    }

    if (message.length < 10) {
      setStatus({
        type: "error",
        message: "Please write a brief message (at least 10 characters).",
      });
      return;
    }

    setStatus({ type: "submitting", message: "" });

    try {
      const useWeb3Forms = Boolean(accessKey);
      const endpoint = useWeb3Forms
        ? "https://api.web3forms.com/submit"
        : `https://formsubmit.co/ajax/${encodeURIComponent(targetEmail)}`;

      const payload = useWeb3Forms
        ? {
            access_key: accessKey,
            name,
            email,
            message,
            subject: `Portfolio inquiry from ${name}`,
            from_name: "Mohasin Khan Portfolio",
          }
        : {
            name,
            email,
            message,
            _subject: `Portfolio inquiry from ${name}`,
            _template: "table",
            _captcha: "false",
          };

      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      const succeeded = response.ok && (data.success === true || data.success === "true");

      if (succeeded) {
        setStatus({
          type: "success",
          message: "Message sent. I will get back to you soon.",
        });
        setForm({ name: "", email: "", message: "", botcheck: "" });
      } else {
        setStatus({
          type: "error",
          message:
            data.message || `Delivery failed. You can email me directly at ${targetEmail}.`,
        });
      }
    } catch {
      setStatus({
        type: "error",
        message: `Network error while sending. Please email me directly at ${targetEmail}.`,
      });
    }
  }

  return (
    <form className="contact-form" onSubmit={handleSubmit} noValidate={false}>
      <input
        type="checkbox"
        name="botcheck"
        tabIndex={-1}
        autoComplete="off"
        className="sr-only"
        checked={Boolean(form.botcheck)}
        onChange={(e) => setForm((f) => ({ ...f, botcheck: e.target.checked ? "1" : "" }))}
      />

      <div className="field">
        <label className="field-label" htmlFor="contact-name">
          Name
        </label>
        <input
          id="contact-name"
          name="name"
          type="text"
          required
          minLength={2}
          autoComplete="name"
          className="field-input"
          placeholder="Your name"
          value={form.name}
          onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
        />
      </div>

      <div className="field">
        <label className="field-label" htmlFor="contact-email">
          Email
        </label>
        <input
          id="contact-email"
          name="email"
          type="email"
          required
          autoComplete="email"
          className="field-input"
          placeholder="you@example.com"
          value={form.email}
          onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
        />
      </div>

      <div className="field">
        <label className="field-label" htmlFor="contact-message">
          Message
        </label>
        <textarea
          id="contact-message"
          name="message"
          required
          minLength={10}
          className="field-textarea"
          placeholder="Tell me what you are building or the role you have in mind."
          value={form.message}
          onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
        />
      </div>

      {status.type === "success" && (
        <div className="form-feedback is-success" role="status">
          {status.message}
        </div>
      )}

      {status.type === "error" && (
        <div className="form-feedback is-error" role="alert">
          {status.message}
        </div>
      )}

      <div>
        <button
          type="submit"
          className="btn-primary"
          disabled={status.type === "submitting"}
        >
          {status.type === "submitting" ? "Sending..." : "Send a Message →"}
        </button>
      </div>
    </form>
  );
}
