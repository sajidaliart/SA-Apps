import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import { SeoHead } from '../components/SeoHead';
import { Button } from '../components/ui/primitives';

export function LoginPage() {
  const { user, signInWithGoogle } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(false);

  const from = (location.state as { from?: string } | null)?.from || '/';

  useEffect(() => {
    if (user) {
      navigate(from, { replace: true });
    }
  }, [user, from, navigate]);

  const handleGoogleSignIn = async () => {
    setLoading(true);
    try {
      await signInWithGoogle();
      toast.success('Signed in to AppVault.');
      navigate(from, { replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to sign in. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-4 py-12">
      <SeoHead
        title="Sign In | AppVault"
        description="Sign in to AppVault to save favorites, post verified reviews, and manage your account."
        canonicalPath="/login"
        noindex
      />
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#059669]/10 text-[#059669]">
          <ShieldCheck className="h-6 w-6" />
        </div>
        <h1 className="mt-4 font-display text-2xl font-bold text-[#0F172A]">
          Sign in to AppVault
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Use your verified Google account to save favorite apps, post reviews, manage your profile, or access authorized admin tools.
        </p>

        <Button
          size="lg"
          variant="secondary"
          className="mt-6 w-full"
          disabled={loading}
          onClick={() => void handleGoogleSignIn()}
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="currentColor"
              d="M21.35 11.1h-9.18v2.73h5.51c-.24 1.29-.97 2.38-2.06 3.11v2.58h3.33c1.95-1.8 3.07-4.45 3.07-7.59 0-.73-.06-1.43-.17-2.1z"
            />
            <path
              fill="currentColor"
              d="M12.17 22c2.78 0 5.12-.92 6.83-2.48l-3.33-2.58c-.92.62-2.11.99-3.5.99-2.69 0-4.97-1.82-5.78-4.26H2.96v2.67A10.29 10.29 0 0 0 12.17 22z"
            />
            <path
              fill="currentColor"
              d="M6.39 13.67a6.16 6.16 0 0 1 0-3.93V7.07H2.96a10.29 10.29 0 0 0 0 9.27l3.43-2.67z"
            />
            <path
              fill="currentColor"
              d="M12.17 5.48c1.51 0 2.87.52 3.94 1.54l2.95-2.95C17.29 2.41 14.95 1.41 12.17 1.41A10.29 10.29 0 0 0 2.96 7.07l3.43 2.67c.81-2.44 3.09-4.26 5.78-4.26z"
            />
          </svg>
          {loading ? 'Signing in...' : 'Continue with Google'}
        </Button>

        <p className="mt-5 text-xs leading-relaxed text-slate-500">
          Public sign-in always creates a standard user account. Administrative privileges are strictly verified on the backend.
        </p>
      </div>
    </div>
  );
}
