'use client';

import { X } from '@phosphor-icons/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';

export default function StoreDrawer({ title, onClose, children, side = 'right', id = 'store-panel' }: { title: string; onClose: () => void; children: ReactNode; side?: 'left' | 'right'; id?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const closeTimer = useRef<number>(undefined);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    const dialog = ref.current;
    const previous = document.activeElement;
    dialog?.showModal();
    dialog?.querySelector<HTMLElement>('[data-drawer-focus]')?.focus();
    return () => {
      window.clearTimeout(closeTimer.current);
      dialog?.close();
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true });
    };
  }, []);

  function closeDrawer() {
    if (closing) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      ref.current?.close();
      onClose();
      return;
    }
    setClosing(true);
    closeTimer.current = window.setTimeout(() => {
      ref.current?.close();
      onClose();
    }, 170);
  }

  return (
    <dialog
      ref={ref}
      id={id}
      data-store-panel={side}
      data-closing={closing || undefined}
      data-lenis-prevent
      aria-labelledby={id + '-title'}
      onCancel={event => {
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        closeDrawer();
      }}
      onKeyDown={event => {
        if (event.key !== 'Escape' || !(event.target instanceof Element) || event.target.closest('dialog') !== event.currentTarget) return;
        event.preventDefault();
        closeDrawer();
      }}
      onClick={event => { if (event.target === event.currentTarget) closeDrawer(); }}
      className={'fixed inset-y-0 m-0 h-dvh max-h-none w-full border-white/15 p-0 text-white shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm ' + (side === 'left' ? 'left-0 right-auto max-w-xs border-r prime-mobile-glass' : 'right-0 left-auto max-w-md border-l bg-[#161616]')}
    >
      <div className="flex h-full min-h-0 flex-col">
        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-white/15 bg-white/[0.05] px-5 py-4 sm:px-7">
          <h2 id={id + '-title'} className="font-bebas text-4xl uppercase leading-none">{title}</h2>
          <button type="button" aria-label={'Close ' + title.toLowerCase()} onClick={closeDrawer}
            className="grid size-11 place-items-center text-white/75 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
            <X size={23} aria-hidden="true" />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
