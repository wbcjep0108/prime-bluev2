'use client';

import Link from 'next/link';
import React, { useEffect, useState, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { MagnifyingGlass, ShoppingBag, UserCircle } from '@phosphor-icons/react';
import { useStorePanels } from './commerce/StorePanels';
import { useCommerce, useCommerceEnabled } from './commerce/useCommerce';
import { usePageTransition } from './TransitionProvider';

const baseLinks = [
  { label: 'Home',  href: '/' },
  { label: 'Shop',  href: '/shop' },
  { label: 'About', href: '/about' },
];

export default function Navbar() {
  const enabled = useCommerceEnabled();
  const { cart } = useCommerce();
  const count = cart.reduce((total, line) => total + line.quantity, 0);
  const openPanel = useStorePanels();
  const [menuOpen, setMenuOpen]   = useState(false);
  const [theme, setTheme]         = useState<'dark' | 'light'>('dark');
  const { navigateTo }            = usePageTransition();
  const navRef                    = useRef<HTMLElement>(null);
  const rafRef                    = useRef<number | null>(null);

  // ── adaptive theme ────────────────────────────────────────────────────────
  const sampleTheme = useCallback(() => {
    const x = window.innerWidth / 2;
    const y = 28;
    const elements = document.elementsFromPoint(x, y);
    for (const el of elements) {
      if (navRef.current && (navRef.current === el || navRef.current.contains(el))) continue;
      const bg = window.getComputedStyle(el).backgroundColor;
      if (!bg || bg === 'rgba(0, 0, 0, 0)' || bg === 'transparent') continue;
      const match = bg.match(/[\d.]+/g);
      if (!match || match.length < 3) continue;
      const r = parseFloat(match[0]);
      const g = parseFloat(match[1]);
      const b = parseFloat(match[2]);
      const a = match[4] ? parseFloat(match[4]) : 1;
      if (a < 0.05) continue;
      const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      setTheme(luminance > 0.45 ? 'light' : 'dark');
      return;
    }
  }, []);

  useEffect(() => {
    let lastChecked = 0;
    const onScroll = () => {
      const now = Date.now();
      if (now - lastChecked < 200) return;
      lastChecked = now;

      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(sampleTheme);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    const t = setTimeout(sampleTheme, 300);
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      clearTimeout(t);
    };
  }, [sampleTheme]);

  // Close mobile menu when clicking outside
  useEffect(() => {
    if (!menuOpen) return;

    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [menuOpen]);

  const textColor = theme === 'light' ? '#000' : '#fff';
  const burgerBg  = theme === 'light' ? 'bg-black' : 'bg-white';

  const iconButton = 'relative grid size-11 shrink-0 place-items-center hover:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-[-3px]';

  return (
    <motion.nav
      ref={navRef}
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: 'easeOut' }}
      className="fixed top-0 left-0 right-0 z-50"
    >
      <div
        className="relative flex items-center justify-between px-6 md:px-12 py-4 transition-colors duration-500"
        style={{ color: textColor, mixBlendMode: 'difference' }}
      >
        {/* Brand */}
        <Link href="/" className="flex items-center" style={{ color: 'inherit' }}>
          <span
            className="text-lg font-sans font-medium tracking-[0.25em] uppercase leading-none transition-colors duration-500"
            style={{ color: 'inherit' }}
          >
            PRIME
          </span>
        </Link>

        <div className="flex items-center gap-1 md:gap-6">
        {/* Desktop Links */}
        <ul className="hidden md:flex items-center gap-8">
          {baseLinks.map((link) => (
            <li key={link.label}>
              <button
                onClick={() => navigateTo(link.href)}
                className="text-[11px] font-medium uppercase tracking-[0.2em] hover-underline transition-all duration-500 opacity-100"
                style={{ color: 'inherit' }}
              >
                {link.label}
              </button>
            </li>
          ))}
        </ul>

        <div className="flex items-center">
          <button type="button" className={iconButton} aria-label="Search products" title="Search products" aria-haspopup="dialog" onClick={() => { setMenuOpen(false); openPanel('search'); }}>
            <MagnifyingGlass size={22} aria-hidden="true" />
          </button>
          <Link href="/account" className={iconButton} aria-label="Account" title="Account" onClick={event => {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            setMenuOpen(false);
            navigateTo('/account');
          }}>
            <UserCircle size={22} aria-hidden="true" />
          </Link>
          {enabled && <button type="button" className={iconButton} aria-label={'Cart' + (count ? ' (' + count + (count === 1 ? ' item)' : ' items)') : '')} title="Cart" aria-haspopup="dialog" onClick={() => { setMenuOpen(false); openPanel('cart'); }}>
            <ShoppingBag size={22} aria-hidden="true" />
            {count > 0 && <span aria-hidden="true" className="absolute right-0 top-0 grid min-w-4 place-items-center rounded-full bg-white px-1 text-[10px] font-bold text-black">{count}</span>}
          </button>}
        </div>

        {/* Mobile hamburger */}
        <button
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle menu"
          aria-expanded={menuOpen}
          aria-controls="storefront-menu"
          className="md:hidden flex flex-col gap-1.5 p-1"
        >
          <span className={`block w-6 h-0.5 ${burgerBg} transition-all duration-500 origin-center ${menuOpen ? 'rotate-45 translate-y-2' : ''}`} />
          <span className={`block w-6 h-0.5 ${burgerBg} transition-all duration-500 ${menuOpen ? 'opacity-0' : ''}`} />
          <span className={`block w-6 h-0.5 ${burgerBg} transition-all duration-500 origin-center ${menuOpen ? '-rotate-45 -translate-y-2' : ''}`} />
        </button>
        </div>
      </div>

      {/* Mobile Dropdown — glassmorphism style with centered text */}
      <motion.div
        id="storefront-menu"
        inert={!menuOpen}
        initial={false}
        animate={{ height: menuOpen ? 'auto' : 0, opacity: menuOpen ? 1 : 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className={'prime-mobile-glass mx-3 overflow-hidden rounded-2xl md:hidden ' + (menuOpen ? 'border border-white/15' : 'border-0')}
      >
        <ul className="flex flex-col px-8 py-6 gap-6">
          {baseLinks.map((link) => (
            <li key={link.label} className="w-full flex justify-center">
              <button
                onClick={() => { setMenuOpen(false); navigateTo(link.href); }}
                className="relative text-center text-white text-xs font-semibold uppercase tracking-[0.25em] transition-all duration-300 hover:text-[#00E5FF] active:text-[#00E5FF] flex items-center justify-center gap-3 group py-1"
              >
                <span className="w-1 h-1 rounded-full bg-[#00E5FF] opacity-0 group-hover:opacity-100 group-active:opacity-100 shadow-[0_0_8px_#00E5FF] transition-all duration-300 transform scale-0 group-hover:scale-100" />
                <span className="transition-transform duration-300 group-hover:scale-105">{link.label}</span>
                <span className="w-1 h-1 rounded-full bg-[#00E5FF] opacity-0 group-hover:opacity-100 group-active:opacity-100 shadow-[0_0_8px_#00E5FF] transition-all duration-300 transform scale-0 group-hover:scale-100" />
              </button>
            </li>
          ))}
        </ul>
      </motion.div>
    </motion.nav>
  );
}
