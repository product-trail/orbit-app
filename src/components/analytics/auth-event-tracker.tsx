"use client";

import { useEffect } from "react";
import { AUTH_EVENT_COOKIE, trackEvent } from "@/lib/analytics";

/**
 * Fires the post-Google-sign-in events. The OAuth round trip leaves the app,
 * so the callback route (server side) decides new vs returning and drops a
 * short-lived cookie; this reads it once, fires the events, and clears it so
 * a refresh can never send them twice.
 */
export function AuthEventTracker() {
  useEffect(() => {
    const match = document.cookie.match(new RegExp(`(?:^|; )${AUTH_EVENT_COOKIE}=([^;]+)`));
    if (!match) return;
    document.cookie = `${AUTH_EVENT_COOKIE}=; path=/; max-age=0`;

    if (match[1] === "google_new") {
      trackEvent("signup_success", { method: "google" });
      trackEvent("login_success", { method: "google", user_type: "new" });
    } else if (match[1] === "google_returning") {
      trackEvent("login_success", { method: "google", user_type: "returning" });
    }
  }, []);

  return null;
}
