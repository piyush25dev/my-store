import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

// This route runs on the server. The service-role key must never be exposed
// to browser code or placed in a NEXT_PUBLIC_ environment variable.
function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  }

  return createClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });
}

export async function POST(request) {
  try {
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
    } = body ?? {};

    if (!event_type || typeof event_type !== 'string') {
      return NextResponse.json(
        { success: false, error: 'event_type is required' },
        { status: 400 }
      );
    }

    const supabaseAdmin = getSupabaseAdmin();
    const { error } = await supabaseAdmin.from('event_logs').insert({
      user_id: user_id || null,
      session_id: session_id || null,
      event_type,
      event_category: event_category || null,
      resource_type: resource_type || null,
      resource_id: resource_id || null,
      properties: properties && typeof properties === 'object' ? properties : {},
      user_agent: user_agent || request.headers.get('user-agent') || null,
      country: country || null,
      device_type: device_type || null,
      ip_address: request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || null,
    });

    if (error) {
      console.error('Event logging error:', error);
      // Event tracking should not break the primary user flow.
      return NextResponse.json({ success: true, logged: false });
    }

    return NextResponse.json({ success: true, logged: true });
  } catch (error) {
    console.error('Event logging error:', error);
    // Keep analytics failures non-blocking for the storefront.
    return NextResponse.json({ success: true, logged: false });
  }
}
