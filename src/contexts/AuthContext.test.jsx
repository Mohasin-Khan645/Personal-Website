import { act, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider, useAuth } from "./AuthContext.jsx";
import ProtectedRoute from "../components/ProtectedRoute.jsx";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  onAuthStateChange: vi.fn(),
  signOut: vi.fn(),
  listener: null,
}));

vi.mock("../lib/supabase.js", () => ({
  isSupabaseConfigured: true,
  MEDIA_BUCKET: "field-notes-media",
  supabase: { auth: mocks },
}));

const testSession = {
  access_token: "unit-test-token",
  user: { id: "unit-test-user", email: "admin@example.invalid" },
};

function ProtectedApp() {
  return (
    <AuthProvider>
      <MemoryRouter initialEntries={["/admin"]}>
        <Routes>
          <Route path="/admin/login" element={<p>Sign in screen</p>} />
          <Route element={<ProtectedRoute />}>
            <Route path="/admin" element={<p>Protected admin screen</p>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  );
}

function LogoutProbe() {
  const { session, signOut } = useAuth();
  return (
    <>
      <span>{session ? "Session active" : "No session"}</span>
      <button type="button" onClick={signOut}>Log out</button>
    </>
  );
}

describe("authentication and protected admin routes", () => {
  let currentSession;

  beforeEach(() => {
    currentSession = null;
    mocks.listener = null;
    mocks.getSession.mockImplementation(async () => ({ data: { session: currentSession }, error: null }));
    mocks.onAuthStateChange.mockImplementation((listener) => {
      mocks.listener = listener;
      return { data: { subscription: { unsubscribe: vi.fn() } } };
    });
    mocks.signOut.mockImplementation(async () => {
      currentSession = null;
      mocks.listener?.("SIGNED_OUT", null);
      return { error: null };
    });
  });

  it("redirects to login when no session is restored", async () => {
    render(<ProtectedApp />);
    expect(await screen.findByText("Sign in screen")).toBeTruthy();
    expect(screen.queryByText("Protected admin screen")).toBeNull();
  });

  it("allows a restored session through the client route guard", async () => {
    currentSession = testSession;
    render(<ProtectedApp />);
    expect(await screen.findByText("Protected admin screen")).toBeTruthy();
  });

  it("tracks auth state changes and uses local sign-out", async () => {
    currentSession = testSession;
    render(
      <AuthProvider>
        <LogoutProbe />
      </AuthProvider>
    );
    expect(await screen.findByText("Session active")).toBeTruthy();

    await act(async () => {
      await screen.getByRole("button", { name: "Log out" }).click();
    });

    expect(mocks.signOut).toHaveBeenCalledWith({ scope: "local" });
    expect(await screen.findByText("No session")).toBeTruthy();
  });
});
