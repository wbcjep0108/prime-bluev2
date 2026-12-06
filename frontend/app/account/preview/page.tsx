import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import CustomerWorkspace from '../../../components/commerce/CustomerWorkspace';

export const metadata: Metadata = { title: 'Account preview | PRIME', robots: { index: false, follow: false } };

export default function AccountPreviewPage() {
  if (process.env.NODE_ENV === 'production' && process.env.PRIME_COMMERCE_PREVIEW !== '1') notFound();
  return <CustomerWorkspace />;
}
