import { sendGAEvent } from "@next/third-parties/google";

/**
 * Thin wrapper over GA4 so event names live in one place and nothing fires
 * outside production (the GA tag itself only loads in production builds —
 * see src/app/layout.tsx). Never pass emails, names, user IDs or free-text
 * error messages as params: fixed labels only.
 */

export type AuthScreen = "login" | "signup";
export type AuthMethod = "email" | "google";
export type UserType = "new" | "returning";

/** Short-lived cookie the OAuth callback leaves so the app can fire the
 * post-Google events exactly once (see src/app/auth/callback/route.ts). */
export const AUTH_EVENT_COOKIE = "orbit_auth_event";

// The GA tag's inline init script (which defines `window.gtag` and runs
// `config`) loads after hydration, so an event fired from an early effect
// (e.g. a page view on first render) can run before it exists. Wait for it,
// for up to ~10s, instead of silently dropping the event.
const READY_RETRY_MS = 200;
const READY_MAX_TRIES = 50;

function whenGtagReady(fn: () => void, tries = 0) {
  if (typeof (window as unknown as { gtag?: unknown }).gtag === "function") {
    fn();
  } else if (tries < READY_MAX_TRIES) {
    window.setTimeout(() => whenGtagReady(fn, tries + 1), READY_RETRY_MS);
  }
}

export function trackEvent(name: string, params: Record<string, string> = {}) {
  if (process.env.NODE_ENV !== "production" || typeof window === "undefined") return;
  try {
    whenGtagReady(() => sendGAEvent("event", name, params));
  } catch {
    // Analytics must never break the app.
  }
}

/** Maps an auth error to a fixed, non-identifying label for `error_type`. */
export function authErrorType(message: string | undefined): string {
  const m = (message ?? "").toLowerCase();
  if (m.includes("invalid login credentials")) return "invalid_credentials";
  if (m.includes("already") && (m.includes("registered") || m.includes("exists"))) {
    return "email_already_registered";
  }
  if (m.includes("password")) return "password_rejected";
  if (m.includes("rate") || m.includes("too many")) return "rate_limited";
  if (m.includes("network") || m.includes("fetch")) return "network";
  return "other";
}
