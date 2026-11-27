'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/hooks/useAuth';

const allowedRoles = ['customer', 'creator', 'admin'];

function safeRole(value) {
  return allowedRoles.includes(value) ? value : 'customer';
}

export default function AuthLayout({ children }) {
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (loading || !user) return;

    let cancelled = false;

    const redirectAuthenticatedUser = async () => {
      // Use metadata immediately as a fallback so a slow profile query
      // or a Supabase RLS/network issue cannot leave this page spinning.
      let role = safeRole(user.user_metadata?.user_role);

      try {
        const profileRequest = supabase
          .from('profiles')
          .select('user_role')
          .eq('id', user.id)
          .maybeSingle();

        const timeout = new Promise((resolve) => {
          setTimeout(() => resolve({ data: null, error: new Error('Profile lookup timed out') }), 2500);
        });

        const { data: profile, error } = await Promise.race([profileRequest, timeout]);

        if (!error && profile?.user_role) {
          role = safeRole(profile.user_role);
        } else if (error) {
          console.warn('Could not load profile role; using auth metadata:', error.message);
        }
      } catch (error) {
        console.warn('Profile lookup failed; using auth metadata:', error);
      }

      if (!cancelled) {
        router.replace(`/dashboard/${role}/overview`);
      }
    };

    redirectAuthenticatedUser();

    return () => {
      cancelled = true;
    };
  }, [user, loading, router]);

  if (loading || user) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-gradient-to-br from-slate-50 via-white to-indigo-50 px-4">
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-slate-200/70 bg-white/90 px-8 py-7 shadow-xl shadow-slate-200/40">
          <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
          <p className="text-sm font-medium text-slate-600">
            {user ? 'You are already signed in. Redirecting...' : 'Checking your session...'}
          </p>
        </div>
      </main>
    );
  }

  return children;
}
