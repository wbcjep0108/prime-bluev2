'use client';

import Link from 'next/link';
import { ArrowSquareOut, ClockCounterClockwise, Folders, Gear, List, Package, Receipt, ShoppingBag, SignOut, SquaresFour, Trash, Users } from '@phosphor-icons/react';
import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import StoreDrawer from './StoreDrawer';

const sections = [
  { id: 'dashboard', label: 'Dashboard', Icon: SquaresFour },
  { id: 'products', label: 'Products', Icon: Package },
  { id: 'categories', label: 'Categories', Icon: Folders },
  { id: 'orders', label: 'Orders', Icon: ShoppingBag },
  { id: 'transactions', label: 'Transactions', Icon: Receipt },
  { id: 'customers', label: 'Customers', Icon: Users },
  { id: 'logs', label: 'Activity log', Icon: ClockCounterClockwise },
  { id: 'trash', label: 'Trash', Icon: Trash },
  { id: 'settings', label: 'Settings', Icon: Gear },
] as const;

type AdminSection = typeof sections[number]['id'];
const serverSnapshot = () => '';
const readHash = () => window.location.hash.slice(1);
const subscribeToHash = (listener: () => void) => {
  window.addEventListener('hashchange', listener);
  return () => window.removeEventListener('hashchange', listener);
};

export function useAdminLocation() {
  const hash = useSyncExternalStore(subscribeToHash, readHash, serverSnapshot);
  const [section, query] = hash.split('?');
  const queue = new URLSearchParams(query).get('queue') ?? '';
  const orderId = section.startsWith('staff-') ? section.slice(6) : undefined;
  const active: AdminSection = orderId ? 'orders' : sections.find(item => item.id === section)?.id ?? 'dashboard';
  return { active, orderId, queue };
}

function StaffNavigation({ active, onNavigate, onSignOut }: { active: AdminSection; onNavigate?: () => void; onSignOut: () => void }) {
  return <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain">
    <nav aria-label="Admin navigation" className="space-y-1 px-3 py-4">
      {sections.map(({ id, label, Icon }) => <a key={id} href={'#' + id} aria-current={active === id ? 'page' : undefined} onClick={onNavigate}
        className={'flex min-h-11 items-center gap-3 px-3 text-sm focus-visible:outline-2 focus-visible:outline-white ' + (
          active === id ? 'bg-white/15 font-semibold text-white ring-1 ring-inset ring-white/15' : 'text-white/70 hover:bg-white/[0.07] hover:text-white'
        )}>
        <Icon size={19} aria-hidden="true" /> {label}
      </a>)}
    </nav>
    <div className="mt-auto grid gap-1 border-t border-white/15 px-3 py-3 text-sm text-white/75">
      <Link href="/shop" className="flex min-h-11 items-center gap-3 px-3 hover:bg-white/5 hover:text-white"><ArrowSquareOut size={18} aria-hidden="true" /> View storefront</Link>
      <button type="button" onClick={onSignOut} className="flex min-h-11 items-center gap-3 px-3 text-left hover:bg-white/5 hover:text-white"><SignOut size={18} aria-hidden="true" /> Sign out</button>
    </div>
  </div>;
}

export default function AdminShell({ active, onSignOut, children }: { active: AdminSection; onSignOut: () => void; children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const revealSection = () => { if (!readHash().startsWith('staff-')) window.scrollTo({ top: 0, behavior: 'instant' }); };
    const desktop = window.matchMedia('(min-width: 768px)');
    const resize = (event: MediaQueryListEvent) => { if (event.matches) setMenuOpen(false); };
    window.addEventListener('hashchange', revealSection);
    desktop.addEventListener('change', resize);
    return () => {
      window.removeEventListener('hashchange', revealSection);
      desktop.removeEventListener('change', resize);
    };
  }, []);

  return <div className="min-h-dvh bg-[#0b0b0b] text-white md:grid md:grid-cols-[14rem_minmax(0,1fr)] lg:grid-cols-[16rem_minmax(0,1fr)]">
    <aside className="hidden border-r border-white/15 bg-[#151515] md:sticky md:top-0 md:flex md:h-dvh md:flex-col" data-lenis-prevent>
      <a href="#dashboard" className="flex min-h-20 items-center gap-3 border-b border-white/15 bg-[#191919] px-6">
        <span className="text-sm font-bold uppercase tracking-[0.25em]">Prime</span>
        <span className="border-l border-white/20 pl-3 text-sm text-white/70">Admin</span>
      </a>
      <StaffNavigation active={active} onSignOut={onSignOut} />
    </aside>
    <main id="admin-main" tabIndex={-1} className="min-w-0 focus:outline-none">
      <header className="prime-mobile-glass sticky top-0 z-20 flex min-h-16 items-center justify-between gap-3 border-b border-white/15 px-4 md:static md:min-h-20 md:!bg-[#191919] md:px-6 md:!shadow-none lg:px-10">
        <div className="flex items-center gap-3">
          <button type="button" aria-label="Open admin menu" aria-expanded={menuOpen} aria-controls={menuOpen ? 'admin-sidebar' : undefined}
            className="grid size-11 place-items-center rounded-full border border-white/20 bg-white/[0.07] focus-visible:outline-2 focus-visible:outline-white md:hidden" onClick={() => setMenuOpen(true)}>
            <List size={22} aria-hidden="true" />
          </button>
          <h1 className="font-bebas text-3xl uppercase leading-none md:text-4xl">Store admin</h1>
        </div>
        <p className="text-xs text-white/65 sm:text-sm">Sample data</p>
      </header>
      <div className="mx-auto max-w-6xl px-4 pb-12 pt-5 sm:px-6 lg:px-10 [&>section]:border [&>section]:border-white/15 [&>section]:bg-[#161616] [&>section]:px-4 sm:[&>section]:px-7">
        {children}
      </div>
    </main>
    {menuOpen && <StoreDrawer id="admin-sidebar" side="left" title="Admin menu" onClose={() => setMenuOpen(false)}>
      <StaffNavigation active={active} onSignOut={onSignOut} onNavigate={() => {
        setMenuOpen(false);
        requestAnimationFrame(() => document.getElementById('admin-main')?.focus({ preventScroll: true }));
      }} />
    </StoreDrawer>}
  </div>;
}
