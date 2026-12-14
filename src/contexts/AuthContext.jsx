import { createContext, useContext, useEffect, useRef, useState } from "react";
import { isSupabaseConfigured, supabase } from "../lib/supabase.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [authError, setAuthError] = useState("");
  const signOutPromiseRef = useRef(null);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!mounted) return;
        if (error) {
          setAuthError(error.message);
          setSession(null);
        } else {
          setSession(data?.session || null);
        }
        setLoading(false);
      })
      .catch((err) => {
        if (!mounted) return;
        setAuthError(err?.message || "Failed to restore authentication session.");
        setSession(null);
        setLoading(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return;
      if (event === "SIGNED_OUT" || event === "TOKEN_REFRESHED" || event === "SIGNED_IN" || event === "USER_UPDATED") {
        setSession(nextSession || null);
      } else {
        setSession(nextSession || null);
      }
    });

    return () => {
      mounted = false;
      listener?.subscription?.unsubscribe();
    };
  }, []);

  async function signIn(email, password) {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error("Supabase environment variables are not configured.");
    }
    setAuthError("");
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) {
      setAuthError(error.message);
      throw error;
    }
    setSession(data.session);
    return data.session;
  }

  function signOut() {
    if (signOutPromiseRef.current) return signOutPromiseRef.current;

    const signOutOperation = (async () => {
      if (!isSupabaseConfigured || !supabase) {
        setSession(null);
        return { signedOut: true, signOutError: null };
      }

      setAuthError("");

      let signOutError = null;
      try {
        // Local scope clears this browser's session and asks Supabase to revoke
        // its refresh token. Already-issued access tokens can remain valid until expiry.
        const { error } = await supabase.auth.signOut({ scope: "local" });
        signOutError = error || null;
      } catch (err) {
        signOutError = err;
      }

      let localSession;
      try {
        const { data, error } = await supabase.auth.getSession();
        if (error) throw error;
        localSession = data?.session || null;
      } catch (err) {
        const message =
          err?.message ||
          "Could not verify that this browser session was cleared. Please retry logout.";
        setAuthError(message);
        throw new Error(message);
      }

      // Trust the SDK's local session storage, not the signOut response alone.
      setSession(localSession);
      if (localSession) {
        const message =
          "Logout could not clear the local session. Protected pages remain available; please retry logout.";
        setAuthError(message);
        throw new Error(message);
      }

      if (signOutError) {
        const message =
          "You are signed out in this browser, but Supabase returned an error during sign-out. Server-side refresh-token revocation may not have completed; already-issued access tokens may remain valid until expiry.";
        setAuthError(message);
        return { signedOut: true, signOutError };
      }

      setAuthError("");
      return { signedOut: true, signOutError: null };
    })();

    signOutPromiseRef.current = signOutOperation;
    void signOutOperation.then(
      () => {
        if (signOutPromiseRef.current === signOutOperation) signOutPromiseRef.current = null;
      },
      () => {
        if (signOutPromiseRef.current === signOutOperation) signOutPromiseRef.current = null;
      }
    );
    return signOutOperation;
  }

  return (
    <AuthContext.Provider
      value={{
        isConfigured: isSupabaseConfigured,
        session,
        user: session?.user || null,
        loading,
        authError,
        signIn,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider.");
  }
  return ctx;
}
