import { createClient } from "npm:@supabase/supabase-js@2.90.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);

  const authorization = req.headers.get("Authorization") || "";
  const token = authorization.replace(/^Bearer\s+/i, "").trim();
  if (!token) return json({ error: "A signed-in session is required." }, 401);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) return json({ error: "Account deletion is not configured." }, 503);

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: authData, error: authError } = await admin.auth.getUser(token);
  const user = authData.user;
  if (authError || !user || !user.email) return json({ error: "Your session could not be verified. Sign in again and retry." }, 401);

  const { data: profile } = await admin.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (profile?.role === "admin") {
    const { count, error: adminCountError } = await admin
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "admin");
    if (adminCountError) return json({ error: "Administrator ownership could not be checked. No account data was deleted." }, 503);
    if ((count ?? 0) <= 1) return json({ error: "The last administrator cannot delete this account until administrator access is transferred." }, 409);
  }

  const displayName = String(user.user_metadata?.full_name || user.email).slice(0, 120);
  const { data: requestRow, error: requestError } = await admin
    .from("data_subject_requests")
    .insert({
      user_id: user.id,
      requester_name: displayName,
      email: user.email,
      request_type: "deletion",
      status: "in_review",
      message: "Authenticated self-service account deletion requested. Account deletion and associated personal-data removal are being processed.",
    })
    .select("id")
    .single();

  if (requestError || !requestRow) return json({ error: "The deletion request could not be recorded. No account data was deleted." }, 500);

  const { error: deletionError } = await admin.auth.admin.deleteUser(user.id);
  if (deletionError) {
    await admin.from("data_subject_requests").update({
      status: "in_review",
      response_notes: "Deletion did not complete. The account remains active and requires administrator review.",
    }).eq("id", requestRow.id);
    return json({ error: "Account deletion could not be completed. Your request has been recorded for administrator review." }, 500);
  }

  await admin.from("data_subject_requests").update({
    status: "completed",
    response_notes: "Account deleted through the authenticated self-service endpoint. Profile, saved opportunities, consent records and application-tracker rows were removed through their configured foreign-key cascades. This request record is retained as a minimal audit record.",
    completed_at: new Date().toISOString(),
  }).eq("id", requestRow.id);

  return json({ success: true, message: "Your Opendora account has been deleted." });
});
