'use client';

import Link from 'next/link';
import { useState, useSyncExternalStore } from 'react';
import { GoogleLogo } from '../auth/GoogleButton';
import AdminWorkspace from './AdminWorkspace';
import { secondary, textLink } from './styles';

const sessionKey = 'prime-admin-preview';
const subscribe = () => () => {};
const serverSnapshot = () => false;

function readSession() {
  try {
    return sessionStorage.getItem(sessionKey) === 'signed-in';
  } catch {
    return false;
  }
}

export default function AdminPreviewGate() {
  const storedSession = useSyncExternalStore(subscribe, readSession, serverSnapshot);
  const [session, setSession] = useState<boolean | null>(null);

  function setSignedIn(signedIn: boolean) {
    try {
      if (signedIn) sessionStorage.setItem(sessionKey, 'signed-in');
      else sessionStorage.removeItem(sessionKey);
    } catch {
      // The preview can still be used when browser storage is unavailable.
    }
    setSession(signedIn);
  }

  if (session ?? storedSession) return <AdminWorkspace onSignOut={() => setSignedIn(false)} />;

  return (
    <main className="grid min-h-dvh place-items-center bg-[#0b0b0b] px-6 py-12 text-white">
      <div className="w-full max-w-md border border-white/20 bg-[#181818] px-6 py-8 text-center shadow-[0_18px_50px_#00000066] sm:px-8 sm:py-10">
        <Link href="/shop" className="inline-flex min-h-11 items-center text-sm font-bold uppercase tracking-[0.25em] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-300">Prime</Link>
        <h1 className="mt-3 font-bebas text-6xl uppercase leading-none">Admin sign in</h1>
        <p id="admin-preview-description" className="mx-auto mt-4 max-w-xs text-sm leading-relaxed text-white/70">Use the Google sign-in demo to open the staff workspace with sample store data.</p>
        <button type="button" aria-describedby="admin-preview-description" className={secondary + ' mt-7 w-full gap-3 normal-case'} onClick={() => setSignedIn(true)}>
          <GoogleLogo />
          Continue with Google
        </button>
        <Link className={textLink + ' mt-6 inline-flex min-h-11 items-center text-sm text-white/75'} href="/shop">Back to shop</Link>
      </div>
    </main>
  );
}
