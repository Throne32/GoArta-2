import { NextRequest, NextResponse } from "next/server";
import { requireRequestUser, apiErrorStatus } from "@/lib/supabaseServer";

export async function GET(request: NextRequest) {
  try {
    const { client, user } = await requireRequestUser(request);
    const id = request.nextUrl.searchParams.get("id");
    if (!id) {
      const { data, error } = await client.from("conversations").select("id,title,created_at,updated_at").eq("user_id", user.id).order("updated_at", { ascending: false });
      if (error) throw error;
      return NextResponse.json((data || []).map((item) => ({ id: item.id, userId: user.id, title: item.title, createdAt: item.created_at, updatedAt: item.updated_at })));
    }
    const { data: conversation, error } = await client.from("conversations").select("id,title,created_at,updated_at").eq("id", id).eq("user_id", user.id).single();
    if (error) return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
    const { data: messages, error: messagesError } = await client.from("messages").select("sender_type,content,created_at").eq("conversation_id", id).order("created_at", { ascending: true });
    if (messagesError) throw messagesError;
    return NextResponse.json({ conversation, messages: (messages || []).map((message) => ({ type: message.sender_type === "user" ? "user" : "ai", text: message.content })) });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to load conversations." }, { status: apiErrorStatus(error) });
  }
}
