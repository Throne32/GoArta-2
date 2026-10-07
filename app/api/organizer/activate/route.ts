import { NextRequest, NextResponse } from "next/server";
import { apiErrorStatus, createServiceClient, requireRequestUser } from "@/lib/supabaseServer";

export async function POST(request: NextRequest) {
  try {
    const authenticated = await requireRequestUser(request);
    if (authenticated.role === "admin" || authenticated.role === "organizer") {
      return NextResponse.json({ role: authenticated.role, message: "Organizer tools are already available." });
    }

    const { data, error } = await createServiceClient()
      .from("users")
      .update({ role: "organizer", updated_at: new Date().toISOString() })
      .eq("id", authenticated.user.id)
      .eq("role", "traveler")
      .select("role")
      .single();

    if (error) throw error;
    return NextResponse.json({ role: data.role, message: "Your Organizer Studio is ready." });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to activate organizer access." },
      { status: apiErrorStatus(error) },
    );
  }
}
