import { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import CheckoutView from '../../components/commerce/CheckoutView';

export const metadata: Metadata = { title: 'Checkout | PRIME', robots: { index: false } };

export default function CheckoutPage() {
  if (process.env.NODE_ENV === 'production' && process.env.PRIME_COMMERCE_PREVIEW !== '1') notFound();
  return <Suspense fallback={<main className="min-h-screen bg-[#080808] p-10 pt-28" role="status">Loading checkout…</main>}><CheckoutView /></Suspense>;
}
