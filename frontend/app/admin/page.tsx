import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import AdminPreviewGate from '../../components/commerce/AdminPreviewGate';

export const metadata: Metadata = { title: 'Admin preview | PRIME', robots: { index: false, follow: false } };

export default function AdminPage() {
  if (process.env.NODE_ENV === 'production' && process.env.PRIME_COMMERCE_PREVIEW !== '1') notFound();
  return <AdminPreviewGate />;
}
