import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ContactForm from "./ContactForm.jsx";

const successResponse = {
  ok: true,
  status: 200,
  json: async () => ({ success: true, message: "Accepted" }),
};

function fillValidForm() {
  fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Casey Example" } });
  fireEvent.change(screen.getByLabelText("Email"), { target: { value: "casey@example.invalid" } });
  fireEvent.change(screen.getByLabelText("Message"), {
    target: { value: "A sufficiently long test message." },
  });
}

describe("contact form", () => {
  beforeEach(() => {
    vi.stubEnv("VITE_WEB3FORMS_ACCESS_KEY", "unit-test-public-key");
    vi.stubEnv("VITE_CONTACT_EMAIL", "contact@example.invalid");
    vi.stubGlobal("fetch", vi.fn());
  });

  it("validates fields before calling the provider", () => {
    render(<ContactForm />);
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "A" } });
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "not-an-email" } });
    fireEvent.change(screen.getByLabelText("Message"), { target: { value: "short" } });
    fireEvent.submit(document.querySelector(".contact-form"));

    expect(screen.getByRole("alert").textContent).toMatch(/name between 2 and 120/i);
    expect(fetch).not.toHaveBeenCalled();
  });

  it.each([
    ["email", "not-an-email", "Please write a message that is at least ten characters."],
    ["message", "short", "This is a valid email message."],
  ])("rejects invalid %s values without sending", (invalidField, value, otherFieldValue) => {
    render(<ContactForm />);
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Casey Example" } });
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: invalidField === "email" ? value : "casey@example.invalid" },
    });
    fireEvent.change(screen.getByLabelText("Message"), {
      target: { value: invalidField === "message" ? value : otherFieldValue },
    });
    fireEvent.submit(document.querySelector(".contact-form"));

    expect(screen.getByRole("alert")).toBeTruthy();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("prevents duplicate submissions while a request is pending", async () => {
    let resolveRequest;
    fetch.mockReturnValue(new Promise((resolve) => { resolveRequest = resolve; }));
    render(<ContactForm />);
    fillValidForm();
    const form = document.querySelector(".contact-form");

    fireEvent.submit(form);
    fireEvent.submit(form);

    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch.mock.calls[0][0]).toBe("https://api.web3forms.com/submit");
    resolveRequest(successResponse);
    expect((await screen.findByRole("status")).textContent).toMatch(/message was submitted/i);
  });

  it("uses the FormSubmit fallback and shows an unconfirmed-delivery error", async () => {
    vi.stubEnv("VITE_WEB3FORMS_ACCESS_KEY", "");
    fetch.mockRejectedValue(new Error("network unavailable"));
    render(<ContactForm />);
    fillValidForm();
    fireEvent.submit(document.querySelector(".contact-form"));

    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));
    expect(fetch.mock.calls[0][0]).toBe(
      "https://formsubmit.co/ajax/contact%40example.invalid"
    );
    expect((await screen.findByRole("alert")).textContent).toMatch(/delivery result could not be confirmed/i);
  });

  it("ignores submissions caught by the honeypot", () => {
    render(<ContactForm />);
    fillValidForm();
    fireEvent.change(document.querySelector('input[name="_honey"]'), {
      target: { value: "automated submission" },
    });
    fireEvent.submit(document.querySelector(".contact-form"));
    expect(fetch).not.toHaveBeenCalled();
  });
});
