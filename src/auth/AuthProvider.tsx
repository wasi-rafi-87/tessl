import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

export type Profile = {
  id: string;
  full_name: string | null;
  country: string | null;
  languages: string[] | null;
  skills: string[] | null;
  experience: string | null;
  work_preferences: Record<string, unknown> | null;
  role: 'user' | 'admin';
};

type AuthContextValue = {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshProfile = async () => {
    const client = supabase;
    if (!client || !session?.user.id) {
      setProfile(null);
      return;
    }
    try {
      const { data, error } = await client
        .from('profiles')
        .select('id,full_name,country,languages,skills,experience,work_preferences,role')
        .eq('id', session.user.id)
        .maybeSingle();
      if (error) throw error;
      setProfile((data as Profile | null) ?? null);
    } catch {
      setProfile(null);
    }
  };

  useEffect(() => {
    const client = supabase;
    if (!client) {
      setLoading(false);
      return;
    }
    let active = true;
    void (async () => {
      try {
        const { data } = await client.auth.getSession();
        if (!active) return;
        setSession(data.session);
        setLoading(false);
        if (data.session?.user) {
          try {
            const { data: row } = await client
              .from('profiles')
              .select('id,full_name,country,languages,skills,experience,work_preferences,role')
              .eq('id', data.session.user.id)
              .maybeSingle();
            if (active) setProfile((row as Profile | null) ?? null);
          } catch {
            if (active) setProfile(null);
          }
        }
      } catch {
        if (!active) return;
        setSession(null);
        setProfile(null);
        setLoading(false);
      }
    })();
    const { data } = client.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      if (!next) setProfile(null);
      else {
        window.setTimeout(() => {
          void (async () => {
            try {
              const { data: row, error } = await client
                .from('profiles')
                .select('id,full_name,country,languages,skills,experience,work_preferences,role')
                .eq('id', next.user.id)
                .maybeSingle();
              if (error) throw error;
              if (active) setProfile((row as Profile | null) ?? null);
            } catch {
              if (active) setProfile(null);
            }
          })();
        }, 0);
      }
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      profile,
      loading,
      refreshProfile,
      signOut: async () => {
        const client = supabase;
        if (client) await client.auth.signOut();
      },
    }),
    [session, profile, loading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used within AuthProvider');
  return value;
}
