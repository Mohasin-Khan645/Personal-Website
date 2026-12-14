import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import AppErrorBoundary from "./AppErrorBoundary.jsx";

function BrokenComponent() {
  throw new Error("test-only render failure");
}

describe("AppErrorBoundary", () => {
  it("replaces a failed render with the recovery screen", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <AppErrorBoundary>
        <BrokenComponent />
      </AppErrorBoundary>
    );

    expect(screen.getByRole("alert").textContent).toMatch(/something went wrong/i);
    expect(screen.getByRole("button", { name: /reload page/i })).toBeTruthy();
  });
});
