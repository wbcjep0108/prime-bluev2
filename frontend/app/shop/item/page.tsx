import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import PreviewProduct from '../../../components/commerce/PreviewProduct';

export default function PreviewProductPage() {
  if (process.env.NODE_ENV === 'production' && process.env.PRIME_COMMERCE_PREVIEW !== '1') notFound();
  return <Suspense fallback={<p role="status">Loading product…</p>}><PreviewProduct /></Suspense>;
}
