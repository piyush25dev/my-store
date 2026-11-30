// app/api/profile/route.js
import { getRequestContext, errorResponse, HttpError } from "@/lib/server/auth";

const PROFILE_COLUMNS =
  "display_name, user_role, avatar_url, phone_number, country, bio, business_name, business_slug, social_links, preferences";

// Only these fields may be changed by the owner. Everything else
// (role, verification, ids, timestamps…) is controlled by the platform.
const EDITABLE_FIELDS = [
  "display_name",
  "bio",
  "avatar_url",
  "phone_number",
  "country",
  "business_name",
  "business_slug",
  "social_links",
  "preferences",
];

// Same shape for GET and PUT so the client never sees fields vanish after saving.
function shapeProfile(row) {
  return { ...row, full_name: row.display_name };
}

export async function GET(request) {
  try {
    const { user, supabase } = await getRequestContext(request);

    const { data: profile, error } = await supabase
      .from("profiles")
      .select(PROFILE_COLUMNS)
      .eq("id", user.id)
      .maybeSingle();

    if (error) throw error;
    if (!profile) {
      return Response.json({ error: "Profile not found", profile: null }, { status: 404 });
    }

    return Response.json({
      success: true,
      profile: shapeProfile(profile),
      user: { id: user.id, email: user.email },
    });
  } catch (error) {
    return errorResponse(error, "Failed to load profile");
  }
}

export async function PUT(request) {
  try {
    const { user, supabase } = await getRequestContext(request);

    let body;
    try {
      body = await request.json();
    } catch {
      throw new HttpError("Invalid JSON body", 400);
    }

    const updates = {};
    // Accept `full_name` as an alias for `display_name`
    if (body.full_name !== undefined) body.display_name = body.full_name;
    for (const key of EDITABLE_FIELDS) {
      if (body[key] !== undefined) updates[key] = body[key];
    }
    if (Object.keys(updates).length === 0) {
      throw new HttpError("No editable fields provided", 400);
    }

    const { data: profile, error } = await supabase
      .from("profiles")
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq("id", user.id)
      .select(PROFILE_COLUMNS)
      .single();

    if (error) throw new HttpError(error.message, 400);

    return Response.json({ success: true, profile: shapeProfile(profile) });
  } catch (error) {
    return errorResponse(error, "Failed to update profile");
  }
}
