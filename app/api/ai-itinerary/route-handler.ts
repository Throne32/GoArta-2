import { NextRequest, NextResponse } from "next/server";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { AIMessage, HumanMessage, SystemMessage } from "@langchain/core/messages";
import { z } from "zod";
import { createRequestClient, getRequestUser } from "@/lib/supabaseServer";

const inputSchema = z.object({
  message: z.string().trim().min(1).max(2000),
  history: z.array(z.object({ type: z.enum(["user", "ai"]), text: z.string().max(6000) })).max(20).default([]),
  conversationId: z.string().uuid().nullable().optional(),
});

const rateWindow = new Map<string, { count: number; resetAt: number }>();
function rateLimited(request: NextRequest) {
  const key = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const now = Date.now();
  const current = rateWindow.get(key);
  if (!current || current.resetAt < now) { rateWindow.set(key, { count: 1, resetAt: now + 60_000 }); return false; }
  current.count += 1;
  return current.count > 10;
}

function isPlanningRequest(message: string, history: Array<{ type: "user" | "ai"; text: string }>) {
  const planningIntent = /\b(itinerar(?:y|ies)|plan(?:ning)? (?:a |my |our |the )?trip|trip (?:plan|schedule)|day[- ]by[- ]day|travel schedule|route|organize my trip|create.{0,35}(?:trip|travel)|build.{0,35}(?:trip|itinerar)|activities for (?:my |the )?trip)\b/i;
  if (planningIntent.test(message)) return true;

  const recentContext = history.slice(-6).map((item) => item.text).join(" ");
  const tripContext = /\b(itinerar(?:y|ies)|day[- ]by[- ]day|trip plan|travel plan)\b/i.test(recentContext);
  return tripContext && message.length > 25;
}

function getHttpStatus(error: unknown): number | null {
  if (typeof error !== "object" || error === null || !("status" in error)) return null;
  return typeof error.status === "number" ? error.status : null;
}

export async function POST(request: NextRequest) {
  if (rateLimited(request)) return NextResponse.json({ error: "Too many requests. Please wait a minute and try again." }, { status: 429 });
  if (!process.env.GOOGLE_API_KEY) return NextResponse.json({ error: "AI itinerary service is not configured yet." }, { status: 503 });

  try {
    const input = inputSchema.parse(await request.json());
    const authenticated = await getRequestUser(request).catch(() => null);
    let eventContext = "No published GoArta events are currently available. Do not invent event names, dates, prices, hosts, or availability.";

    try {
      const client = createRequestClient(request);
      const { data } = await client.from("events").select("title,date_range,venue_name,categories,description").eq("publication_status", "published").eq("status", "Upcoming").gt("starts_at", new Date().toISOString()).order("starts_at", { ascending: true, nullsFirst: false }).limit(12);
      if (data?.length) eventContext = `These are the only live GoArta events you may present as currently available:\n${data.map((event) => `- ${event.title} | ${event.date_range} | ${event.venue_name} | ${(event.categories || []).join(", ")} | ${event.description}`).join("\n")}`;
    } catch { /* The AI can still offer clearly-labelled general guidance. */ }

    const system = `You are GoArta's careful Goa itinerary companion. Today is ${new Date().toISOString()}.
Create practical, respectful plans focused on Goa's living culture, local food, music, architecture, nature and sensible travel time.
Never invent an event, host, price, opening time, endorsement, verified status or remaining capacity.
Only describe an event as available when it appears in LIVE EVENT DATA below. Everything else must be labelled as a general suggestion that the traveller should verify.
Ask for missing essentials such as dates, trip length, starting area, mobility needs and interests when they materially affect the plan.
Use clear day-by-day headings, realistic travel pacing, and concise safety or accessibility notes. Do not use emoji.

LIVE EVENT DATA:
${eventContext}`;

    const priorHistory = input.history.at(-1)?.type === "user" && input.history.at(-1)?.text === input.message ? input.history.slice(0, -1) : input.history;
    const messages = [new SystemMessage(system), ...priorHistory.slice(-12).map((item) => item.type === "user" ? new HumanMessage(item.text) : new AIMessage(item.text)), new HumanMessage(input.message)];
    const fallbackModel = process.env.GOOGLE_AI_MODEL;
    const planningRequest = isPlanningRequest(input.message, priorHistory);
    const chatModelName = process.env.GOOGLE_AI_CHAT_MODEL || fallbackModel || "gemini-3.5-flash-lite";
    const modelName = planningRequest
      ? process.env.GOOGLE_AI_PLANNING_MODEL || fallbackModel || "gemini-3.8-flash"
      : chatModelName;
    const invokeModel = (name: string, maxRetries: number) => new ChatGoogleGenerativeAI({
      model: name,
      apiKey: process.env.GOOGLE_API_KEY,
      temperature: 0.45,
      maxRetries,
    }).invoke(messages);

    let result;
    try {
      result = await invokeModel(modelName, 2);
    } catch (error) {
      if (!planningRequest || getHttpStatus(error) !== 503 || modelName === chatModelName) throw error;
      result = await invokeModel(chatModelName, 1);
    }
    const aiResponse = typeof result.content === "string" ? result.content : JSON.stringify(result.content);

    let conversationId = input.conversationId || null;
    let savedItinerary = false;
    if (authenticated) {
      const { client, user } = authenticated;
      if (conversationId) {
        const { data } = await client.from("conversations").select("id").eq("id", conversationId).eq("user_id", user.id).maybeSingle();
        if (!data) conversationId = null;
      }
      if (!conversationId) {
        const title = input.message.replace(/\s+/g, " ").slice(0, 60) || "Goa itinerary";
        const { data } = await client.from("conversations").insert({ user_id: user.id, title }).select("id").single();
        conversationId = data?.id || null;
      }
      if (conversationId) await client.from("messages").insert([{ conversation_id: conversationId, sender_type: "user", content: input.message }, { conversation_id: conversationId, sender_type: "ai", content: aiResponse }]);

      if (/^save\s+(this|my|the)\s+itinerary/i.test(input.message)) {
        const lastPlan = [...input.history].reverse().find((item) => item.type === "ai")?.text || aiResponse;
        const { error } = await client.from("itineraries").insert({ user_id: user.id, title: "Saved Goa itinerary", destination: "Goa", content: { itinerary: lastPlan, saved_from_conversation: conversationId } });
        savedItinerary = !error;
      }
    }

    return NextResponse.json({ aiResponse, history: [...input.history, { type: "ai", text: aiResponse }].slice(-20), conversationId, savedItinerary, persistence: authenticated ? "account" : "session" });
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: error.issues[0]?.message || "Invalid request." }, { status: 400 });
    console.error("AI itinerary error:", error);
    return NextResponse.json({ error: "The itinerary service could not respond. Please try again shortly." }, { status: 502 });
  }
}

