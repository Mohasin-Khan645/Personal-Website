import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "./App.jsx";

vi.mock("./lib/supabase.js", () => ({
  isSupabaseConfigured: false,
  MEDIA_BUCKET: "field-notes-media",
  supabase: null,
}));

function renderAt(path) {
  window.history.replaceState({ idx: 0 }, "", path);
  return render(<App />);
}

describe("public routes", () => {
  afterEach(() => {
    window.history.replaceState({ idx: 0 }, "", "/");
  });

  it("renders the homepage route", async () => {
    renderAt("/");
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /building software and the infrastructure behind it/i,
      })
    ).toBeTruthy();
  });

  it("renders the public notes index at its configured route", async () => {
    renderAt("/field-notes");
    expect(await screen.findByRole("heading", { name: /engineering notes from real systems/i })).toBeTruthy();
  });

  it("loads an individual published static note by direct route", async () => {
    renderAt("/field-notes/the-deployment-worked");
    expect(await screen.findByRole("heading", { level: 1, name: /the deployment worked/i })).toBeTruthy();
  });

  it("redirects an unknown route to the homepage", async () => {
    renderAt("/this-route-does-not-exist");
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /building software and the infrastructure behind it/i,
      })
    ).toBeTruthy();
  });
});
