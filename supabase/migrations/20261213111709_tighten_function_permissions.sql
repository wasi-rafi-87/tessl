-- Restrict the signup-trigger helper from direct API execution.
-- It is invoked by the auth.users trigger, not by browser clients.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
