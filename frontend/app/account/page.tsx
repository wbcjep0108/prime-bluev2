import type { Metadata } from 'next';
import AccountView from '../../components/account/AccountView';
import CustomerWorkspace from '../../components/commerce/CustomerWorkspace';

const preview = process.env.NODE_ENV !== 'production' || process.env.PRIME_COMMERCE_PREVIEW === '1';

export const metadata: Metadata = {
  title: 'Account | Prime Blue',
  description: 'Your Prime account.',
  ...(preview ? { robots: { index: false, follow: false } } : {}),
};

export default function AccountPage() {
  return preview ? <CustomerWorkspace /> : <AccountView />;
}
