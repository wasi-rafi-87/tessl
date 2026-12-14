import { supabase } from './supabase';

export type OpendoraEvent = 'page_view' | 'opportunity_view' | 'apply_click' | 'signup_started' | 'signup_completed' | 'assessment_completed';

export async function trackEvent(event_name: OpendoraEvent, path: string): Promise<void> {
  if (!supabase || !path.startsWith('/') || path.length > 300) return;
  try {
    await supabase.functions.invoke('track-event', {
      body: { event_name, path },
    });
  } catch {
    // Analytics must never interrupt a user's primary action.
  }
}
