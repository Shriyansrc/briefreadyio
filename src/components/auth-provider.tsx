import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

const AuthContext = createContext<{
  user: User | null;
  loading: boolean;
  recovery: boolean;
  signOut: () => Promise<void>;
} | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [recovery, setRecovery] = useState(false);
  const router = useRouter();
  const queryClient = useQueryClient();

  useEffect(() => {
    // Capture recovery intent before the auth client removes tokens from the URL.
    const recoveryLink = new URLSearchParams(window.location.hash.slice(1)).get("type") === "recovery";
    let active = true;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      setUser(session?.user ?? null);
      setLoading(false);
      if (event === "PASSWORD_RECOVERY" || (event === "INITIAL_SESSION" && recoveryLink && session)) setRecovery(true);
      if (event === "SIGNED_OUT") setRecovery(false);
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      // Run outside the auth callback to avoid blocking the client's session lock.
      queueMicrotask(() => {
        if (!active) return;
        void router.invalidate();
        if (event !== "SIGNED_OUT") void queryClient.invalidateQueries();
      });
    });
    return () => { active = false; subscription.unsubscribe(); };
  }, [router, queryClient]);

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    await router.navigate({ to: "/auth", replace: true });
  }

  return <AuthContext.Provider value={{ user, loading, recovery, signOut }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("AuthProvider is required");
  return value;
}

export function AccountControl() {
  const { user, loading, signOut } = useAuth();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (loading) return <span aria-live="polite">Checking account…</span>;
  if (!user) return <AuthLink />;
  return <span className="account-control">
    <span className="account-email" title={user.email}>{user.email ?? "Signed in"}</span>
    <button disabled={busy} onClick={async () => {
      setError(""); setBusy(true);
      try { await signOut(); } catch { setError("Could not sign out. Please try again."); }
      finally { setBusy(false); }
    }}>{busy ? "Signing out…" : "Sign out"}</button>
    {error && <span role="alert">{error}</span>}
  </span>;
}

import { Link } from "@tanstack/react-router";
function AuthLink() { return <Link to="/auth">Sign in</Link>; }