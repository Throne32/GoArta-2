"use client";

import { supabaseClient } from "@/lib/supabaseClient";

export async function authenticatedHeaders(extra?: HeadersInit) {
  const { data } = await supabaseClient.auth.getSession();
  const headers = new Headers(extra);
  if (data.session?.access_token) headers.set("Authorization", `Bearer ${data.session.access_token}`);
  return headers;
}

