import { fireEvent, render, screen, waitFor, cleanup } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthScreen } from "@/components/auth-screen";

const mocks = vi.hoisted(() => ({
  navigate: vi.fn(),
  signUp: vi.fn(),
  signInWithPassword: vi.fn(),
  resetPasswordForEmail: vi.fn(),
  updateUser: vi.fn(),
  signOut: vi.fn(),
  auth: { user: null as null | { email: string }, loading: false, recovery: false },
}));
vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => mocks.navigate,
  Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
}));
vi.mock("@/components/auth-provider", () => ({ useAuth: () => ({ ...mocks.auth, signOut: mocks.signOut }) }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: mocks } }));
vi.mock("@/integrations/lovable", () => ({ lovable: { auth: {} } }));
vi.mock("@lovable.dev/cloud-auth-js/react", () => ({ LovableMark: () => null }));

afterEach(cleanup);
beforeEach(() => {
  vi.clearAllMocks();
  mocks.auth = { user: null, loading: false, recovery: false };
});

function credentials() {
  fireEvent.change(screen.getByLabelText("Email"), { target: { value: "test@example.com" } });
  fireEvent.change(screen.getByLabelText(/Password/), { target: { value: "safe-password-123" } });
}

describe("Account flows", () => {
  it("requires email confirmation when signup returns no session", async () => {
    mocks.signUp.mockResolvedValue({ data: { session: null }, error: null });
    render(<AuthScreen />);
    fireEvent.click(screen.getByRole("button", { name: "Sign up" }));
    credentials();
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));
    await screen.findByText("Check your email to confirm your account before signing in.");
    expect(mocks.navigate).not.toHaveBeenCalled();
    expect(mocks.signUp).toHaveBeenCalledWith(expect.objectContaining({ options: { emailRedirectTo: window.location.origin } }));
  });
  it("returns home after successful sign-in", async () => {
    mocks.signInWithPassword.mockResolvedValue({ error: null });
    render(<AuthScreen />);
    credentials();
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    await waitFor(() => expect(mocks.navigate).toHaveBeenCalledWith({ to: "/" }));
  });
  it("does not navigate when credentials are rejected", async () => {
    mocks.signInWithPassword.mockResolvedValue({ error: new Error("Invalid login credentials") });
    render(<AuthScreen />);
    credentials();
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid login credentials");
    expect(mocks.navigate).not.toHaveBeenCalled();
  });
  it("sends reset links to the public recovery page", async () => {
    mocks.resetPasswordForEmail.mockResolvedValue({ error: null });
    render(<AuthScreen />);
    fireEvent.click(screen.getByRole("button", { name: "Forgot password?" }));
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "test@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Send reset link" }));
    await waitFor(() => expect(mocks.resetPasswordForEmail).toHaveBeenCalledWith("test@example.com", { redirectTo: `${window.location.origin}/reset-password` }));
  });
  it("does not allow resetting a password without a recovery session", () => {
    mocks.auth.user = { email: "test@example.com" };
    render(<AuthScreen reset />);
    expect(screen.queryByLabelText(/^New password/)).not.toBeInTheDocument();
    expect(mocks.updateUser).not.toHaveBeenCalled();
  });
  it("updates the recovery password without a current password and signs out", async () => {
    mocks.auth = { user: { email: "test@example.com" }, loading: false, recovery: true };
    mocks.updateUser.mockResolvedValue({ error: null });
    render(<AuthScreen reset />);
    fireEvent.change(screen.getByLabelText(/^New password/), { target: { value: "new-password-123" } });
    fireEvent.change(screen.getByLabelText("Confirm new password"), { target: { value: "new-password-123" } });
    fireEvent.click(screen.getByRole("button", { name: "Save new password" }));
    await waitFor(() => expect(mocks.signOut).toHaveBeenCalled());
    expect(mocks.updateUser).toHaveBeenCalledWith({ password: "new-password-123" });
  });
  it("rejects mismatched recovery passwords", async () => {
    mocks.auth = { user: { email: "test@example.com" }, loading: false, recovery: true };
    render(<AuthScreen reset />);
    fireEvent.change(screen.getByLabelText(/^New password/), { target: { value: "new-password-123" } });
    fireEvent.change(screen.getByLabelText("Confirm new password"), { target: { value: "different-password" } });
    fireEvent.click(screen.getByRole("button", { name: "Save new password" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Your passwords do not match.");
    expect(mocks.updateUser).not.toHaveBeenCalled();
  });
});