import { useRef, useState } from "react";
import { site } from "../data/site.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_NAME_LENGTH = 120;
const MAX_EMAIL_LENGTH = 254;
const MAX_MESSAGE_LENGTH = 5000;

export default function ContactForm() {
  const [form, setForm] = useState({ name: "", email: "", message: "", botcheck: "", honey: "" });
  const [status, setStatus] = useState({ type: "idle", message: "" });
  const submissionInProgressRef = useRef(false);
  const accessKey = import.meta.env.VITE_WEB3FORMS_ACCESS_KEY?.trim();
  const targetEmail = (import.meta.env.VITE_CONTACT_EMAIL || site.email).trim();

  async function handleSubmit(e) {
    e.preventDefault();

    if (submissionInProgressRef.current || form.botcheck || form.honey) return;

    const name = form.name.trim();
    const email = form.email.trim();
    const message = form.message.trim();

    if (name.length < 2 || name.length > MAX_NAME_LENGTH) {
      setStatus({
        type: "error",
        message: `Please enter a name between 2 and ${MAX_NAME_LENGTH} characters.`,
      });
      return;
    }

    if (email.length > MAX_EMAIL_LENGTH || !EMAIL_RE.test(email)) {
      setStatus({
        type: "error",
        message: `Please enter a valid email address no longer than ${MAX_EMAIL_LENGTH} characters.`,
      });
      return;
    }

    if (message.length < 10 || message.length > MAX_MESSAGE_LENGTH) {
      setStatus({
        type: "error",
        message: `Please write a message between 10 and ${MAX_MESSAGE_LENGTH} characters.`,
      });
      return;
    }

    submissionInProgressRef.current = true;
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
            botcheck: form.botcheck,
            subject: `Portfolio inquiry from ${name}`,
            from_name: "Mohasin Khan Portfolio",
          }
        : {
            name,
            email,
            message,
            _honey: form.honey,
            _subject: `Portfolio inquiry from ${name}`,
            _template: "table",
          };

      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(payload),
      });

      let data = null;
      try {
        data = await response.json();
      } catch {
        // A provider response that cannot be parsed does not confirm delivery.
      }
      const succeeded = response.ok && (data?.success === true || data?.success === "true");
      const providerMessage = data?.message || data?.body?.message;

      if (succeeded) {
        setStatus({
          type: "success",
          message: "Your message was submitted. I will get back to you soon.",
        });
        setForm((current) =>
          current.name.trim() === name &&
          current.email.trim() === email &&
          current.message.trim() === message
            ? { name: "", email: "", message: "", botcheck: "", honey: "" }
            : current
        );
      } else {
        const providerRejected =
          data?.success === false ||
          data?.success === "false" ||
          (!response.ok && response.status < 500);
        const deliveryUnconfirmed =
          response.status >= 500 || (response.ok && !providerRejected);
        setStatus({
          type: "error",
          message: deliveryUnconfirmed
            ? `The delivery result could not be confirmed. Your message may have been received; check before retrying, or email me directly at ${targetEmail}.`
            : providerMessage ||
              `The delivery provider rejected your message. You can email me directly at ${targetEmail}.`,
        });
      }
    } catch {
      setStatus({
        type: "error",
        message: `The delivery result could not be confirmed. Your message may have been received; check before retrying, or email me directly at ${targetEmail}.`,
      });
    } finally {
      submissionInProgressRef.current = false;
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
        disabled={status.type === "submitting"}
        checked={Boolean(form.botcheck)}
        onChange={(e) => setForm((f) => ({ ...f, botcheck: e.target.checked ? "1" : "" }))}
      />

      <input
        type="text"
        name="_honey"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="sr-only"
        disabled={status.type === "submitting"}
        value={form.honey}
        onChange={(e) => setForm((f) => ({ ...f, honey: e.target.value }))}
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
          maxLength={MAX_NAME_LENGTH}
          disabled={status.type === "submitting"}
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
          maxLength={MAX_EMAIL_LENGTH}
          disabled={status.type === "submitting"}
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
          maxLength={MAX_MESSAGE_LENGTH}
          disabled={status.type === "submitting"}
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
