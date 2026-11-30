import { getRequestContext, errorResponse } from "@/lib/server/auth";

export async function GET(request) {
  try {
    const { user } = await getRequestContext(request);
    return Response.json({ success: true, user });
  } catch (error) {
    return errorResponse(error, "Failed to get user");
  }
}
