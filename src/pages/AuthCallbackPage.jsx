import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PawPrint, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { readSupabaseAccessToken, signOutSupabase } from '../services/supabase';

export default function AuthCallbackPage() {
  const { loginWithGoogle } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const startedRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    async function completeGoogleLogin() {
      try {
        const accessToken = await readSupabaseAccessToken();
        if (!accessToken) {
          throw new Error('No Google sign-in session was returned. Please try again.');
        }

        const result = await loginWithGoogle(accessToken);
        if (!mountedRef.current) return;

        if (!result.ok) {
          await signOutSupabase();
          setError(result.error || 'Google authentication failed.');
          return;
        }

        showToast(`Welcome, ${result.user.name.split(' ')[0]}!`);
        navigate('/account', { replace: true });
      } catch (err) {
        if (!mountedRef.current) return;
        setError(err.message || 'Could not complete Google Sign-In.');
      }
    }

    completeGoogleLogin();
  }, [loginWithGoogle, navigate, showToast]);

  return (
    <div className="container auth-page">
      <div className="auth-card" style={{ textAlign: 'center' }}>
        <div
          className="brand-icon"
          style={{ width: 54, height: 54, margin: '0 auto 14px', borderRadius: 18 }}
        >
          {error ? <AlertCircle size={28} /> : <PawPrint size={28} strokeWidth={2.5} />}
        </div>

        {error ? (
          <>
            <h1 style={{ fontSize: '1.6rem', marginBottom: 8 }}>Google Sign-In Failed</h1>
            <p className="text-secondary mb-3">{error}</p>
            <div className="flex-gap" style={{ justifyContent: 'center' }}>
              <Link to="/login" className="btn btn-primary">
                Back to Login
              </Link>
              <Link to="/" className="btn btn-outline">
                Home
              </Link>
            </div>
          </>
        ) : (
          <>
            <h1 style={{ fontSize: '1.6rem', marginBottom: 8 }}>Completing Google Sign-In...</h1>
            <p className="text-secondary">
              Verifying your Google account securely with PawMart and loading your profile.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
