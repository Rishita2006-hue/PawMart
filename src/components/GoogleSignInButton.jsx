import { useState } from 'react';
import { isSupabaseConfigured, startGoogleOAuth } from '../services/supabase';
import { useToast } from '../context/ToastContext';

function GoogleIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.5 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.45c-.28 1.5-1.12 2.77-2.39 3.62v3h3.87c2.26-2.08 3.57-5.15 3.57-8.83z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1C3.25 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.3A7.2 7.2 0 0 1 4.9 12c0-.8.14-1.57.38-2.3V6.6H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.4l4-3.1z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0 7.31 0 3.25 2.7 1.28 6.6l4 3.1c.95-2.84 3.6-4.95 6.72-4.95z"
      />
    </svg>
  );
}

export default function GoogleSignInButton({ label = 'Continue with Google' }) {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(false);

  const handleClick = async () => {
    if (!isSupabaseConfigured) {
      showToast(
        'Google Sign-In is not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.',
        'info'
      );
      return;
    }

    setLoading(true);
    try {
      await startGoogleOAuth();
    } catch (err) {
      showToast(err.message || 'Could not start Google Sign-In.', 'error');
      setLoading(false);
    }
  };

  return (
    <div>
      <button
        type="button"
        className="btn btn-google btn-full"
        onClick={handleClick}
        disabled={loading}
      >
        <GoogleIcon />
        <span>{loading ? 'Redirecting to Google...' : label}</span>
      </button>
      {!isSupabaseConfigured && (
        <p className="text-muted" style={{ fontSize: '0.76rem', textAlign: 'center', marginTop: 8 }}>
          Awaiting Supabase env vars (<code>VITE_SUPABASE_URL</code>, <code>VITE_SUPABASE_ANON_KEY</code>).
        </p>
      )}
    </div>
  );
}
