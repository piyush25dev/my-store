import { supabaseAdmin } from "@/lib/supabase";
import { NextResponse } from "next/server";

const MAX_PROPERTIES_BYTES = 4000;

export async function POST(request) {
  // Analytics must never break the page: always answer 200.
  try {
    if (!supabaseAdmin) return NextResponse.json({ success: true, skipped: true });

    const body = await request.json();
    const {
      user_id,
      session_id,
      event_type,
      event_category,
      resource_type,
      resource_id,
      properties,
      user_agent,
      country,
      device_type,
    } = body || {};

    if (!event_type) return NextResponse.json({ success: true, skipped: true });

    // Don't let this public endpoint be used to store arbitrarily large payloads
    const safeProps =
      properties && JSON.stringify(properties).length <= MAX_PROPERTIES_BYTES
        ? properties
        : null;

    const forwarded = request.headers.get("x-forwarded-for");

    // Fire and forget
    supabaseAdmin
      .from("event_logs")
      .insert({
        user_id,
        session_id,
        event_type,
        event_category,
        resource_type,
        resource_id,
        properties: safeProps,
        user_agent,
        country,
        device_type,
        ip_address: forwarded ? forwarded.split(",")[0].trim() : null,
      })
      .then(({ error }) => {
        if (error) console.error("Event logging error:", error.message);
      });
  } catch (error) {
    console.error("Event logging error:", error);
  }
  return NextResponse.json({ success: true });
}
