'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { getCurrentUser } from '../../lib/auth/api';
import AuthShell from './AuthShell';

export default function GuestAuth({ title, children }: { title: string; children: ReactNode }) {
  const router = useRouter();
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    let active = true;
    void getCurrentUser().then((result) => {
      if (!active) return;
      if (result.ok) router.replace('/account');
      else setShowForm(true);
    });
    return () => { active = false; };
  }, [router]);

  return showForm ? children : (
    <AuthShell title={title}>
      <p role="status" className="text-sm text-white/70">Checking your session…</p>
    </AuthShell>
  );
}
