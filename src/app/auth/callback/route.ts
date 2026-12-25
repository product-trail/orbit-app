import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { AUTH_EVENT_COOKIE } from "@/lib/analytics";

// An account created within this window of the OAuth return is a brand-new
// signup (Supabase creates the account during this very code exchange).
const NEW_ACCOUNT_WINDOW_MS = 2 * 60 * 1000;

/**
 * Shared landing point for every Supabase auth flow that hands back a `code`
 * to exchange for a session: Google OAuth, email confirmation links, and
 * invite-by-email links. `next` controls where the user lands afterwards
 * (defaults to the app resolver, which routes to their workspace).
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/app";

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const response = NextResponse.redirect(`${origin}${next}`);
      // Analytics only: tell the client whether this Google sign-in created
      // the account (new) or not (returning). Read once by AuthEventTracker.
      if (searchParams.get("flow") === "google" && data.user) {
        const isNew = Date.now() - new Date(data.user.created_at).getTime() < NEW_ACCOUNT_WINDOW_MS;
        response.cookies.set(AUTH_EVENT_COOKIE, isNew ? "google_new" : "google_returning", {
          path: "/",
          maxAge: 120,
          sameSite: "lax",
          secure: process.env.NODE_ENV === "production",
        });
      }
      return response;
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
}
