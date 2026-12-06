'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import AuthShell from '../auth/AuthShell';
import FormAlert from '../auth/FormAlert';
import TransitionLink from '../auth/TransitionLink';
import { usePageTransition } from '../TransitionProvider';
import { getCurrentUser, submitLogout } from '../../lib/auth/api';
import type { AuthFailure, AuthUser } from '../../lib/auth/types';

type AccountState =
  | { status: 'loading' }
  | { status: 'authenticated'; user: AuthUser }
  | { status: 'error'; error: AuthFailure };

const ERROR_HEADINGS = {
  OFFLINE: 'You’re offline',
  NETWORK: 'Connection unavailable',
  SERVER: 'Account service unavailable',
};

export default function AccountView() {
  const router = useRouter();
  const { navigateTo } = usePageTransition();
  const [state, setState] = useState<AccountState>({ status: 'loading' });
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  // Bumping this re-runs the load, which is how "Try again" works.
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;

    getCurrentUser().then((result) => {
      if (cancelled) return;
      if (result.ok) {
        setState({ status: 'authenticated', user: result.user });
      } else if (result.code === 'UNAUTHORIZED') {
        router.replace('/login');
      } else {
        // The server could not be reached. That is not the same as "not logged in".
        setState({ status: 'error', error: result });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [attempt, router]);

  const retry = useCallback(() => {
    setState({ status: 'loading' });
    setAttempt((n) => n + 1);
  }, []);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    setLogoutError(null);

    const result = await submitLogout();
    // A 401 means the session already ended, which is the outcome we wanted.
    if (result.ok || result.code === 'UNAUTHORIZED') {
      navigateTo('/login');
      // Stay in the loading state while the page-transition curtain plays.
      return;
    }
    setLogoutError(result.message);
    setLoggingOut(false);
  };

  if (state.status === 'loading') {
    return (
      <AuthShell title="Account">
        <div role="status" className="flex items-center gap-3 text-sm text-white/70">
          <span
            aria-hidden="true"
            className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white"
          />
          Loading your account...
        </div>
      </AuthShell>
    );
  }

  if (state.status === 'authenticated') {
    return (
      <AuthShell title="Account" subtitle="Your profile details.">
        <div className="flex flex-col gap-6">
          <FormAlert variant="error" message={logoutError} />

          <dl className="divide-y divide-white/20 border-y border-white/20">
            <div className="grid gap-1 py-4 sm:grid-cols-[6rem_minmax(0,1fr)]">
              <dt className="text-xs font-semibold uppercase tracking-widest text-white/70">Name</dt>
              <dd className="break-words text-base text-white">{state.user.name}</dd>
            </div>
            <div className="grid gap-1 py-4 sm:grid-cols-[6rem_minmax(0,1fr)]">
              <dt className="text-xs font-semibold uppercase tracking-widest text-white/70">Email</dt>
              <dd className="break-words text-base text-white">{state.user.email}</dd>
            </div>
          </dl>
        </div>

        <div className="mt-8">
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            aria-busy={loggingOut}
            className="min-h-11 rounded-sm border border-white/30 px-5 text-xs font-bold uppercase tracking-widest transition-colors hover:border-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#00E5FF] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loggingOut ? 'Logging out...' : 'Log out'}
          </button>
        </div>
      </AuthShell>
    );
  }

  const { code, message } = state.error;
  const title = code === 'OFFLINE' || code === 'NETWORK' || code === 'SERVER'
    ? ERROR_HEADINGS[code]
    : 'Account unavailable';

  return (
    <AuthShell title={title}>
      <div className="flex flex-col gap-5">
        <FormAlert variant="error" message={message} />
        <button type="button" onClick={retry} className="mt-2 flex min-h-12 w-full items-center justify-center gap-3 rounded-sm bg-white px-5 py-3 text-xs font-bold uppercase tracking-widest text-black transition-colors hover:bg-white/85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#00E5FF] disabled:cursor-not-allowed disabled:opacity-60">
          Try again
        </button>
        <TransitionLink
          href="/login"
          className="flex min-h-12 w-full items-center justify-center rounded-sm border border-white/35 px-5 py-3 text-xs font-bold uppercase tracking-widest text-white transition-colors hover:border-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#00E5FF]"
        >
          Log in
        </TransitionLink>
      </div>
    </AuthShell>
  );
}
