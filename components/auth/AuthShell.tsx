'use client';

import type { ReactNode } from 'react';
import Navbar from '../Navbar';
import TransitionLink from './TransitionLink';

interface AuthShellProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
  /** The three switch-link props go together. Omit all of them for no footer link. */
  switchPrompt?: string;
  switchLabel?: string;
  switchHref?: string;
}

export default function AuthShell({
  title,
  subtitle,
  children,
  switchPrompt,
  switchLabel,
  switchHref,
}: AuthShellProps) {
  return (
    <div className="min-h-screen bg-[#080808] text-white selection:bg-white selection:text-black">
      <Navbar />

      <main className="mx-auto grid min-h-svh w-full max-w-6xl content-start px-6 pb-16 pt-28 md:px-12 md:pt-32">
        <section className="grid border-y border-white/20 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
          <header className="flex flex-col items-center justify-center border-b border-white/20 px-3 py-7 text-center md:border-b-0 md:border-r md:py-12">
            <h1 className="font-bebas text-[clamp(2rem,12vw,3.75rem)] uppercase leading-[0.95] tracking-tight md:text-[clamp(2.5rem,5.4vw,4.5rem)]">
              {title}
            </h1>
            {subtitle && <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/70 md:text-base">{subtitle}</p>}
            {switchHref && switchLabel ? (
              <p className="mt-6 flex flex-col items-center gap-2 text-sm text-white/70">
                {switchPrompt && <span>{switchPrompt}</span>}
                <TransitionLink
                  href={switchHref}
                  className="inline-flex min-h-11 items-center justify-center rounded-sm border border-white/35 px-5 py-2 text-xs font-bold uppercase tracking-widest text-white transition-colors hover:border-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#00E5FF]"
                >
                  {switchLabel}
                </TransitionLink>
              </p>
            ) : null}
          </header>

          <div className="min-w-0 py-8 md:px-10 md:py-12 lg:px-14">
            {children}
          </div>
        </section>
      </main>
    </div>
  );
}
