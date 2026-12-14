import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowUpRight, Check } from 'lucide-react';
import { useAuth } from './AuthProvider';
import { supabase } from '../lib/supabase';

export function AuthCallback() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [working, setWorking] = useState(true);
  const [status, setStatus] = useState('Checking your confirmation link…');

  useEffect(() => {
    let active = true;
    async function complete() {
      if (!supabase) {
        if (active) {
          setStatus('Account confirmation is not available because the authentication service is not configured.');
          setWorking(false);
        }
        return;
      }

      const errorDescription = params.get('error_description');
      if (errorDescription) {
        if (active) {
          setStatus('This confirmation link could not be completed. It may have expired or already been used. Return to sign in and request a new confirmation email.');
          setWorking(false);
        }
        return;
      }

      const code = params.get('code');
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) {
          if (active) {
            setStatus('This confirmation link could not be completed. It may have expired or already been used. Return to sign in and request a new confirmation email.');
            setWorking(false);
          }
          return;
        }
      }

      const { data, error } = await supabase.auth.getSession();
      if (!active) return;
      if (error) {
        setStatus('We could not verify the confirmation session. Please return to sign in and try again.');
        setWorking(false);
        return;
      }
      if (data.session) {
        setStatus('Your account is confirmed. Opening your private workspace…');
        setWorking(false);
        navigate('/saved', { replace: true });
        return;
      }
      setStatus('No active session was created. Return to sign in after confirming your email. You can request a fresh confirmation link from the sign-up screen.');
      setWorking(false);
    }

    void complete().catch(() => {
      if (active) {
        setStatus('We could not complete this confirmation link. Please return to sign in and request a new one.');
        setWorking(false);
      }
    });
    return () => { active = false; };
  }, [navigate, params]);

  useEffect(() => {
    if (!loading && user && !working) navigate('/saved', { replace: true });
  }, [loading, user, working, navigate]);

  return (
    <div className="page-wrap auth-callback-page">
      <div className="page-intro">
        <span className="mono">ACCOUNT / CONFIRMATION</span>
        <h1>One last<br /><em>step.</em></h1>
        <p>Opendora is checking your secure account confirmation.</p>
      </div>
      <div className="workspace-gate" role="status" aria-live="polite">
        {working ? <div className="loading-line">Checking your confirmation…</div> : <Check size={34} />}
        <h2>{working ? 'Checking your link' : user ? 'Confirmation received' : 'Confirmation not completed'}</h2>
        <p>{status}</p>
        {!working && !user && <Link to="/join" className="button button-ink">Return to sign in <ArrowUpRight size={16} /></Link>}
      </div>
    </div>
  );
}
