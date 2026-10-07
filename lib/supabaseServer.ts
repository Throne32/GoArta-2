import { createClient, SupabaseClient, User } from "@supabase/supabase-js";
import { NextRequest } from "next/server";

type AppRole = "traveler" | "organizer" | "admin";

function configuration() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) throw new Error("Supabase is not configured.");
  return { url, anonKey };
}

export function createRequestClient(request?: NextRequest): SupabaseClient {
  const { url, anonKey } = configuration();
  const authorization = request?.headers.get("authorization");
  return createClient(url, anonKey, {
    global: authorization ? { headers: { Authorization: authorization } } : undefined,
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function getRequestUser(request: NextRequest) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const client = createRequestClient(request);
  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user) return null;
  return { client, user: data.user };
}

export async function requireRequestUser(request: NextRequest): Promise<{ client: SupabaseClient; user: User; role: AppRole }> {
  const authenticated = await getRequestUser(request);
  if (!authenticated) throw new Error("UNAUTHORIZED");
  const { data: profile, error } = await authenticated.client.from("users").select("role").eq("id", authenticated.user.id).single();
  if (error) throw new Error("PROFILE_UNAVAILABLE");
  return { ...authenticated, role: (profile?.role || "traveler") as AppRole };
}

export function createServiceClient() {
  const { url } = configuration();
  const serviceKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey) throw new Error("Supabase service role is not configured.");
  return createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
}

export function apiErrorStatus(error: unknown) {
  const message = error instanceof Error ? error.message : "UNKNOWN";
  if (message === "UNAUTHORIZED") return 401;
  if (message === "FORBIDDEN") return 403;
  if (message === "PROFILE_UNAVAILABLE") return 503;
  if (message === "Supabase is not configured.") return 503;
  return 500;
}

