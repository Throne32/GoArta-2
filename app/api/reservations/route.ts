import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiErrorStatus, requireRequestUser } from "@/lib/supabaseServer";

const reservationSchema = z.object({ eventId: z.string().uuid(), guestCount: z.number().int().min(1).max(8) });

export async function POST(request: NextRequest) {
  try {
    const { client, user } = await requireRequestUser(request);
    const input = reservationSchema.parse(await request.json());
    const { data, error } = await client.from("reservations").upsert({ event_id: input.eventId, user_id: user.id, guest_count: input.guestCount, status: "requested" }, { onConflict: "event_id,user_id" }).select().single();
    if (error?.code === "23514") return NextResponse.json({ error: error.message }, { status: 409 });
    if (error) throw error;
    return NextResponse.json(data, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof z.ZodError ? error.issues[0]?.message : error instanceof Error ? error.message : "Unable to request seats." }, { status: error instanceof z.ZodError ? 400 : apiErrorStatus(error) });
  }
}

