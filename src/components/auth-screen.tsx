import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./auth-provider";

export const DEMO_ACCOUNT = { email: "demo@briefreadyio.app", password: "BriefDemo-b5gndh" };

export function AuthScreen({ reset = false }: { reset?: boolean }) {
  const { user, loading, recovery, signOut } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup" | "forgot">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const title = reset
    ? "Set a new password"
    : mode === "signup"
      ? "Create your account"
      : mode === "forgot"
        ? "Reset your password"
        : "Welcome back";

  function switchMode(next: typeof mode) {
    setMode(next);
    setError("");
    setMessage("");
    setPassword("");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    if (reset && password !== confirmation) {
      setError("Your passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      if (reset) {
        if (!user || !recovery) {
          setError("Open a valid password reset link from your email first.");
          return;
        }
        const { error: updateError } = await supabase.auth.updateUser({ password });
        if (updateError) throw updateError;
        await signOut();
      } else if (mode === "forgot") {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (resetError) throw resetError;
        setMessage("If an account exists for this email, you’ll receive a password reset link.");
      } else if (mode === "signup") {
        const { data, error: signupError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (signupError) throw signupError;
        if (data.session) await navigate({ to: "/" });
        else setMessage("Check your email to confirm your account before signing in.");
      } else {
        const { error: signinError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (signinError) throw signinError;
        await navigate({ to: "/" });
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function social(provider: "google" | "lovable") {
    setBusy(true);
    setError("");
    try {
      const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin });
      if (result.error) throw result.error;
      if (!result.redirected) await navigate({ to: "/" });
    } catch {
      setError("Sign-in did not complete. Please try again or use email.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <Link to="/" className="auth-brand">
        BRIEFREADY
      </Link>
      <section className="auth-card" aria-labelledby="auth-title">
        <p className="auth-eyebrow">A CLEARER START</p>
        <h1 id="auth-title">{title}</h1>
        <p className="auth-description">
          {reset
            ? "Choose a new password for your BriefReady account."
            : "Turn a vague client message into a clear brief."}
        </p>
        {loading ? (
          <p role="status">Checking account…</p>
        ) : user && !reset ? (
          <>
            <p role="status">You’re signed in as {user.email}.</p>
            <Link className="auth-primary" to="/">
              Back to BriefReady
            </Link>
            <button
              className="auth-text"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                setError("");
                try {
                  await signOut();
                } catch {
                  setError("Could not sign out. Please try again.");
                } finally {
                  setBusy(false);
                }
              }}
            >
              Sign out
            </button>
          </>
        ) : reset && (!recovery || !user) ? (
          <>
            <p role="status">Open a valid password reset link from your email first. The link may have expired.</p>
            <Link className="auth-primary" to="/auth">
              Request another link
            </Link>
          </>
        ) : (
          <>
            {!reset && mode !== "forgot" && (
              <div className="auth-demo">
                <p className="auth-demo-title">Demo account</p>
                <p className="auth-demo-note">
                  No sign-up needed. This is a sample session: anything you type stays in this browser and is not saved
                  to the account, so the next visitor starts clean.
                </p>
                {mode === "signup" && (
                  <p className="auth-demo-note auth-demo-warn">
                    A new account needs a confirmation email before its first sign-in. The demo login below works
                    straight away.
                  </p>
                )}
                <p className="auth-demo-cred">
                  <span>Email</span> {DEMO_ACCOUNT.email}
                </p>
                <p className="auth-demo-cred">
                  <span>Password</span> {DEMO_ACCOUNT.password}
                </p>
                <button
                  className="auth-text"
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setEmail(DEMO_ACCOUNT.email);
                    setPassword(DEMO_ACCOUNT.password);
                    setError("");
                    setMessage("");
                  }}
                >
                  Fill the demo login
                </button>
              </div>
            )}
            {!reset && mode !== "forgot" && (
              <div className="auth-socials">
                <button className="auth-social auth-google" disabled={busy} onClick={() => void social("google")}>
                  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                    />
                  </svg>
                  Continue with Google
                </button>
                <button className="auth-social" disabled={busy} onClick={() => void social("lovable")}>
                  <LovableMark className="auth-mark" />
                  Continue with Lovable
                </button>
                <div className="auth-divider">or use your email</div>
              </div>
            )}
            <form onSubmit={submit}>
              {!reset && (
                <label htmlFor="auth-email">
                  Email
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={busy}
                  />
                </label>
              )}
              {(reset || mode !== "forgot") && (
                <label htmlFor="auth-password">
                  {reset ? "New password" : "Password"}
                  <input
                    id="auth-password"
                    type="password"
                    autoComplete={reset || mode === "signup" ? "new-password" : "current-password"}
                    minLength={reset || mode === "signup" ? 8 : undefined}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={busy}
                  />
                  {(reset || mode === "signup") && <small>Use at least 8 characters.</small>}
                </label>
              )}
              {reset && (
                <label htmlFor="auth-confirm">
                  Confirm new password
                  <input
                    id="auth-confirm"
                    type="password"
                    autoComplete="new-password"
                    required
                    value={confirmation}
                    onChange={(e) => setConfirmation(e.target.value)}
                    disabled={busy}
                  />
                </label>
              )}
              <button className="auth-primary" disabled={busy} type="submit">
                {busy
                  ? "Please wait…"
                  : reset
                    ? "Save new password"
                    : mode === "signup"
                      ? "Create account"
                      : mode === "forgot"
                        ? "Send reset link"
                        : "Sign in"}
              </button>
            </form>
            {!reset && (
              <div className="auth-options">
                {mode === "signin" ? (
                  <>
                    <button className="auth-text" disabled={busy} onClick={() => switchMode("forgot")}>
                      Forgot password?
                    </button>
                    <p>
                      New to BriefReady?{" "}
                      <button className="auth-text" disabled={busy} onClick={() => switchMode("signup")}>
                        Sign up
                      </button>
                    </p>
                  </>
                ) : (
                  <button className="auth-text" disabled={busy} onClick={() => switchMode("signin")}>
                    Back to sign in
                  </button>
                )}
              </div>
            )}
          </>
        )}
        {error && (
          <p className="auth-error" role="alert">
            {error}
          </p>
        )}
        {message && (
          <p className="auth-message" role="status">
            {message}
          </p>
        )}
      </section>
      <Link to="/" className="auth-back">
        ← Back to BriefReady
      </Link>
    </main>
  );
}
