"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isAdminEmail } from "@/lib/data/admin-analytics";

export type DeleteUserResult = { ok: true } | { ok: false; error: string };

/**
 * Founder-only: permanently deletes a user's account. Re-verifies the caller
 * against ADMIN_EMAILS on the server (never trust the client). The user's
 * work is handed to the workspace owner by the `on_profile_deleted` trigger
 * (migration 0010), so this only has to delete the auth user.
 */
export async function deleteUserAction(userId: string): Promise<DeleteUserResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !isAdminEmail(user.email)) {
    return { ok: false, error: "Not authorized." };
  }
  if (userId === user.id) {
    return { ok: false, error: "You can't delete your own account here." };
  }

  const admin = createAdminClient();
  const { error } = await admin.auth.admin.deleteUser(userId);
  if (error) {
    return {
      ok: false,
      error: /database error/i.test(error.message)
        ? "Database error deleting user. Make sure migration 0010_user_deletion_handover.sql has been run."
        : error.message,
    };
  }

  revalidatePath("/admin");
  return { ok: true };
}
