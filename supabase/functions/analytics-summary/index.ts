import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigins = new Set([
  "https://opendora.vercel.app",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
]);
const corsHeaders = (origin: string | null) => ({
  "Access-Control-Allow-Origin": origin && allowedOrigins.has(origin) ? origin : "https://opendora.vercel.app",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
});

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  const cors = corsHeaders(origin);
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405, headers: cors });
  if (origin && !allowedOrigins.has(origin)) return new Response("Origin not allowed", { status: 403, headers: cors });

  try {
    const url = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
    if (!url || !serviceKey || !token) return new Response("Authentication required", { status: 401, headers: cors });

    const adminClient = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: authData, error: authError } = await adminClient.auth.getUser(token);
    if (authError || !authData.user) return new Response("Authentication required", { status: 401, headers: cors });

    const { data: profile, error: profileError } = await adminClient
      .from("profiles")
      .select("role")
      .eq("id", authData.user.id)
      .maybeSingle();
    if (profileError || profile?.role !== "admin") return new Response("Administrator access required", { status: 403, headers: cors });

    const { data, error } = await adminClient.from("analytics_summary").select("event_name,total_events,last_7_days,unique_network_addresses_7d").order("event_name");
    if (error) throw error;
    return new Response(JSON.stringify({ metrics: data || [] }), { status: 200, headers: { ...cors, "Content-Type": "application/json" } });
  } catch {
    return new Response(JSON.stringify({ error: "Analytics could not be loaded" }), { status: 500, headers: { ...cors, "Content-Type": "application/json" } });
  }
});
