import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiErrorStatus, createServiceClient, requireRequestUser } from "@/lib/supabaseServer";

const schema = z.object({ publication_status: z.enum(["pending", "published", "rejected"]) }).strict();

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { role } = await requireRequestUser(request);
    if (role !== "admin") throw new Error("FORBIDDEN");
    const { id } = await context.params;
    const input = schema.parse(await request.json());
    const { data, error } = await createServiceClient().from("events").update({
      publication_status: input.publication_status,
      published_at: input.publication_status === "published" ? new Date().toISOString() : null,
    }).eq("id", id).select("id,title,organizer_id,date_range,venue_name,publication_status,created_at").single();
    if (error) throw error;
    return NextResponse.json(data);
  } catch (error) {
    const status = error instanceof z.ZodError ? 400 : apiErrorStatus(error);
    return NextResponse.json({ error: error instanceof z.ZodError ? error.issues[0]?.message : error instanceof Error ? error.message : "Unable to update this event." }, { status });
  }
}
