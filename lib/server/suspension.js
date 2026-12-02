// Server-only. Suspending an account must do three things, not just set a flag:
//   1. store the flag in profiles.preferences (merged, so other preferences survive)
//   2. ban the Supabase Auth user so password login and token refresh fail
//   3. (elsewhere) the API and the app reject suspended users
const BAN_FOREVER = "876000h"; // ~100 years; Supabase has no "permanent" value

/** preferences object with `suspended` set, keeping every other saved preference. */
export async function mergedPreferences(adminClient, profileId, suspended) {
  const { data } = await adminClient
    .from("profiles")
    .select("preferences")
    .eq("id", profileId)
    .maybeSingle();
  const current = data?.preferences && typeof data.preferences === "object" ? data.preferences : {};
  return { ...current, suspended };
}

/**
 * Block (or restore) the account's ability to sign in.
 * Returns true when Supabase Auth accepted the change.
 */
export async function setLoginBlocked(adminClient, userId, blocked) {
  const { error } = await adminClient.auth.admin.updateUserById(userId, {
    ban_duration: blocked ? BAN_FOREVER : "none",
  });
  if (error) {
    console.warn(`[suspension] could not ${blocked ? "ban" : "unban"} auth user ${userId}:`, error.message);
    return false;
  }
  return true;
}
