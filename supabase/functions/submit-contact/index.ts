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
const clean = (value: unknown, max: number) => String(value ?? "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim().slice(0, max);

async function hashIp(value: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const digest = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest)).map((part) => part.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  const cors = corsHeaders(origin);
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405, headers: cors });
  if (origin && !allowedOrigins.has(origin)) return new Response("Origin not allowed", { status: 403, headers: cors });
  if (Number(req.headers.get("content-length") || 0) > 8192) return new Response("Payload too large", { status: 413, headers: cors });

  try {
    const body = await req.json();
    if (clean(body?.website, 200)) return new Response(JSON.stringify({ accepted: true }), { status: 202, headers: { ...cors, "Content-Type": "application/json" } });

    const name = clean(body?.name, 120);
    const email = clean(body?.email, 254).toLowerCase();
    const organisation = clean(body?.organisation, 160);
    const message = clean(body?.message, 3000);
    const inquiryType = clean(body?.inquiry_type, 40);
    const requestType = clean(body?.request_type, 40);
    const privacy = inquiryType === "privacy_request";
    const validInquiryTypes = new Set(["partnership", "opportunity", "research", "other"]);
    const validRequestTypes = new Set(["access", "portability", "correction", "withdraw_consent", "deletion"]);
    if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 20 || message.length > 3000) {
      return new Response(JSON.stringify({ error: "Please check the required fields and try again." }), { status: 400, headers: { ...cors, "Content-Type": "application/json" } });
    }
    if ((!privacy && !validInquiryTypes.has(inquiryType)) || (privacy && !validRequestTypes.has(requestType))) {
      return new Response(JSON.stringify({ error: "Invalid request type." }), { status: 400, headers: { ...cors, "Content-Type": "application/json" } });
    }

    const url = Deno.env.get("SUPABASE_URL");
    const secret = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !secret) throw new Error("Server configuration unavailable");
    const ip = req.headers.get("cf-connecting-ip") || req.headers.get("x-real-ip") || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const ipHash = await hashIp(ip, secret);
    const admin = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
    const since = new Date(Date.now() - 10 * 60_000).toISOString();
    const { count, error: countError } = await admin.from("contact_rate_limits").select("id", { count: "exact", head: true }).eq("ip_hash", ipHash).gte("submitted_at", since);
    if (countError) throw countError;
    if ((count || 0) >= 5) return new Response(JSON.stringify({ error: "Please wait before sending another request." }), { status: 429, headers: { ...cors, "Content-Type": "application/json" } });

    const { error: limitError } = await admin.from("contact_rate_limits").insert({ ip_hash: ipHash });
    if (limitError) throw limitError;
    const result = privacy
      ? await admin.from("data_subject_requests").insert({ requester_name: name, email, request_type: requestType, message })
      : await admin.from("business_inquiries").insert({ name, email, organisation, inquiry_type: inquiryType, message });
    if (result.error) throw result.error;

    return new Response(JSON.stringify({ accepted: true }), { status: 202, headers: { ...cors, "Content-Type": "application/json" } });
  } catch {
    return new Response(JSON.stringify({ error: "Your request could not be submitted. Please retry." }), { status: 500, headers: { ...cors, "Content-Type": "application/json" } });
  }
});
