// Per-account storage for a signed-in user. Everything lives in the Supabase
// user_metadata of the account, so there is no new table and no migration.
import { supabase } from "@/integrations/supabase/client";
import type { Overrides } from "./analysis";

export interface AccountSnapshot {
  requests: any[];
  overrides: Overrides;
}

/** The shared demo login. Its session is deliberately browser-local. */
export const DEMO_EMAIL = "demo@briefreadyio.app";
export function isDemoAccount(email: string | null | undefined): boolean {
  return (email ?? "").trim().toLowerCase() === DEMO_EMAIL;
}

const EMPTY: Overrides = { labels: {}, vague: [] };
const MAX_BYTES = 60000;

function cleanOverrides(raw: any): Overrides {
  if (!raw || typeof raw !== "object") return { labels: {}, vague: [] };
  return {
    labels: raw.labels && typeof raw.labels === "object" ? raw.labels : {},
    vague: Array.isArray(raw.vague) ? raw.vague.filter((w: unknown) => typeof w === "string") : [],
  };
}

/** Read the signed-in user's saved requests and corrections. Null when signed out. */
export async function pullAccountData(): Promise<{ email: string; data: AccountSnapshot } | null> {
  try {
    const { data } = await supabase.auth.getSession();
    const user = data.session?.user;
    if (!user) return null;
    const raw = (user.user_metadata as any)?.briefready;
    return {
      email: user.email ?? "your account",
      data: {
        requests: Array.isArray(raw?.requests) ? raw.requests : [],
        overrides: cleanOverrides(raw?.overrides),
      },
    };
  } catch {
    return null;
  }
}

/** Save the signed-in user's requests and corrections to their account. */
export async function pushAccountData(data: AccountSnapshot): Promise<boolean> {
  try {
    let requests = Array.isArray(data.requests) ? data.requests.slice(0, 10) : [];
    // Keep the metadata small: drop the oldest requests until it fits.
    while (requests.length && JSON.stringify(requests).length > MAX_BYTES) requests = requests.slice(0, -1);
    const { error } = await supabase.auth.updateUser({
      data: { briefready: { requests, overrides: data.overrides, updatedAt: new Date().toISOString() } },
    });
    return !error;
  } catch {
    return false;
  }
}

export function mergeOverrides(local: Overrides, remote: Overrides): Overrides {
  return {
    labels: { ...(remote.labels ?? {}), ...(local.labels ?? {}) },
    vague: Array.from(new Set([...(remote.vague ?? []), ...(local.vague ?? [])])),
  };
}

export function mergeRequests(local: any[], remote: any[]): any[] {
  const byId = new Map<string, any>();
  for (const r of [...remote, ...local]) {
    if (!r || typeof r !== "object" || !r.id) continue;
    const key = String(r.id);
    const seen = byId.get(key);
    if (!seen || (r.ts ?? 0) >= (seen.ts ?? 0)) byId.set(key, r);
  }
  return [...byId.values()].sort((a, b) => (b.ts ?? 0) - (a.ts ?? 0)).slice(0, 12);
}
