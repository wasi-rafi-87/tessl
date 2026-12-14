import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigins = new Set([
  "https://opendora.vercel.app",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
]);
const allowedEvents = new Set([
  "page_view",
  "opportunity_view",
  "apply_click",
  "signup_started",
  "assessment_completed",
]);
const corsHeaders = (origin: string | null) => ({
  "Access-Control-Allow-Origin": origin && allowedOrigins.has(origin) ? origin : "https://opendora.vercel.app",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
});

async function hash(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest)).map((part) => part.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  const cors = corsHeaders(origin);
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405, headers: cors });
  if (origin && !allowedOrigins.has(origin)) return new Response("Origin not allowed", { status: 403, headers: cors });

  try {
    const body = await req.json();
    const eventName = String(body?.event_name || "");
    const path = String(body?.path || "");
    if (!allowedEvents.has(eventName) || !path.startsWith("/") || path.startsWith("//") || path.length > 300) {
      return new Response(JSON.stringify({ error: "Invalid event" }), { status: 400, headers: { ...cors, "Content-Type": "application/json" } });
    }

    const ip = req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const ipHash = await hash(ip);
    const client = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const since = new Date(Date.now() - 60_000).toISOString();
    const { count, error: countError } = await client
      .from("analytics_events")
      .select("id", { count: "exact", head: true })
      .eq("ip_hash", ipHash)
      .gte("created_at", since);
    if (countError) throw countError;
    if ((count || 0) >= 40) {
      return new Response(JSON.stringify({ error: "Rate limit exceeded" }), { status: 429, headers: { ...cors, "Content-Type": "application/json" } });
    }

    const { error } = await client.from("analytics_events").insert({ event_name: eventName, path, ip_hash: ipHash });
    if (error) throw error;
    return new Response(JSON.stringify({ accepted: true }), { status: 202, headers: { ...cors, "Content-Type": "application/json" } });
  } catch {
    return new Response(JSON.stringify({ error: "Event could not be recorded" }), { status: 500, headers: { ...cors, "Content-Type": "application/json" } });
  }
});
