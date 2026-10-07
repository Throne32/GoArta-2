import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabaseServer";

const schema = z.object({ email: z.string().trim().email().max(254) });

export async function POST(request: NextRequest) {
  try {
    const { email } = schema.parse(await request.json());
    const client = createServiceClient();
    const { error } = await client.from("newsletter_subscribers").upsert({ email: email.toLowerCase(), unsubscribed_at: null }, { onConflict: "email" });
    if (error) throw error;
    return NextResponse.json({ message: "You are on the Sunday dispatch list." }, { status: 201 });
  } catch (error) {
    const status = error instanceof z.ZodError ? 400 : 503;
    return NextResponse.json({ error: error instanceof z.ZodError ? "Enter a valid email address." : "Newsletter signup is not configured yet." }, { status });
  }
}
