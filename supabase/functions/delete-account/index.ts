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

  const { data: profile, error: profileError } = await admin.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (profileError) return json({ error: "Account permissions could not be checked. No account data was deleted." }, 503);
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

  const { error: inquiryCleanupError } = await admin
    .from("business_inquiries")
    .delete()
    .eq("email", user.email);
  if (inquiryCleanupError) {
    await admin.from("data_subject_requests").update({
      status: "in_review",
      response_notes: "Contact-record cleanup failed. The account remains active and requires administrator review.",
    }).eq("id", requestRow.id);
    return json({ error: "Your contact records could not be cleared. Your account remains active; the request is queued for review." }, 500);
  }

  const { error: priorRequestCleanupError } = await admin
    .from("data_subject_requests")
    .delete()
    .eq("email", user.email)
    .neq("id", requestRow.id);
  if (priorRequestCleanupError) {
    await admin.from("data_subject_requests").update({
      status: "in_review",
      response_notes: "Prior privacy-request cleanup failed. The account remains active and requires administrator review.",
    }).eq("id", requestRow.id);
    return json({ error: "Earlier privacy records could not be cleared. Your account remains active; the request is queued for review." }, 500);
  }

  const { error: deletionError } = await admin.auth.admin.deleteUser(user.id);
  if (deletionError) {
    await admin.from("data_subject_requests").update({
      status: "in_review",
      response_notes: "Deletion did not complete. The account remains active and requires administrator review.",
    }).eq("id", requestRow.id);
    return json({ error: "Account deletion could not be completed. Your request has been recorded for administrator review." }, 500);
  }

  const { error: auditError } = await admin.from("data_subject_requests").update({
    requester_name: "Deleted account",
    email: `deleted-${user.id}@redacted.invalid`,
    status: "completed",
    response_notes: "Authenticated self-service account deletion completed. The profile, consent records, saved opportunities, application tracker, previous privacy requests and contact enquiries were deleted. This anonymised audit record is retained; provider backups and security logs follow their retention schedules.",
    completed_at: new Date().toISOString(),
  }).eq("id", requestRow.id);

  if (auditError) {
    await admin.from("data_subject_requests").delete().eq("id", requestRow.id);
  }

  return json({ success: true, message: "Your Opendora account has been deleted." });
});
