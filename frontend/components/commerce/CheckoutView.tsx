'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { cartRows, money, quote } from '../../lib/commerce/model';
import type { Address, Order, PaymentScenario } from '../../lib/commerce/model';
import { submitPreviewOrder, update } from '../../lib/commerce/preview';
import { CommercePreview } from './CommercePreview';
import AddressFields, { emptyAddress } from './AddressFields';
import OrderDetail from './OrderDetail';
import FormAlert from '../auth/FormAlert';
import { useCommerce } from './useCommerce';
import { useStorePanels } from './StorePanels';
import { field, primary, secondary, textLink } from './styles';

export default function CheckoutView() {
  const store = useCommerce();
  const openPanel = useStorePanels();
  const router = useRouter();
  const search = useSearchParams();
  const totals = quote(store, 'standard');
  const [speed, setSpeed] = useState<'standard' | 'express'>('standard');
  const [address, setAddress] = useState<Address | null>(null);
  const [saveAddress, setSaveAddress] = useState(false);
  const [scenario, setScenario] = useState<PaymentScenario>('approved');
  const [error, setError] = useState('');
  const [order, setOrder] = useState<Order>();
  const customer = store.customer;
  const unknown = store.transactions.find(item => item.customer === customer?.email && customer && item.status === 'Unknown')?.id;
  const delivery = address ?? customer?.addresses.find(item => item.id === customer.defaultAddress) ?? { ...emptyAddress(), name: customer?.name ?? '' };
  const currentTotals = speed === 'standard' ? totals : quote(store, speed);
  const rows = cartRows(store);

  function place(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!currentTotals.valid || unknown) return;
    const fields = ['name', 'street', 'city', 'region', 'postal'] as const;
    if (fields.some(key => !delivery[key].trim())) { setError('Complete all delivery fields.'); return; }
    const result = submitPreviewOrder(delivery, speed, scenario);
    if (!result.order) {
      setError(result.error ?? 'The order could not be placed.');
      return;
    }
    if (saveAddress && !delivery.id) {
      update(state => {
        if (!state.customer) return state;
        const saved = { ...delivery, id: crypto.randomUUID() };
        const profile = { ...state.customer, addresses: [...state.customer.addresses, saved], defaultAddress: state.customer.defaultAddress ?? saved.id };
        return { ...state, customer: profile, profiles: { ...state.profiles, [profile.email]: profile } };
      });
    }
    setError('');
    setOrder(result.order);
    router.replace('/checkout?order=' + result.order.id, { scroll: false });
  }

  const currentOrder = store.orders.find(item => item.id === (order?.id ?? search.get('order')) && item.customer === customer?.email);
  if (currentOrder) return (
    <CommercePreview title={currentOrder.payment === 'Pending' ? 'Payment processing' : 'Order confirmed'} links={[]}>
      <div className="py-6">
        <p role="status">Order {currentOrder.id} · {currentOrder.payment}</p>
        <OrderDetail order={currentOrder} />
        {currentOrder.payment === 'Pending' && <p className="mb-4 text-sm text-white/70">You can update this sample payment in the admin preview and return to check its status.</p>}
        <div className="flex flex-wrap gap-3">
          <Link className={primary} href={'/account#' + currentOrder.id}>View order</Link>
          <Link className={secondary} href="/shop">Continue shopping</Link>
        </div>
      </div>
    </CommercePreview>
  );

  return (
    <CommercePreview title="Checkout" links={[]}>
      {!customer || !rows.length ? <div className="py-8">
        <p className="mb-4">{!customer ? 'Start from your cart to sign in and continue.' : 'There are no items to check out.'}</p>
        {rows.length ? <button type="button" className={primary} onClick={() => openPanel('cart')}>Open cart</button> : <Link href="/shop" className={primary}>Shop flavors</Link>}
      </div> : <form onSubmit={place} className="grid gap-8 py-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(16rem,1fr)]">
        <div className="grid gap-6">
          <section aria-labelledby="delivery-heading">
            <h2 id="delivery-heading" className="mb-3 font-bebas text-3xl uppercase">Delivery details</h2>
            {customer.addresses.length > 0 && <label className="mb-4 grid gap-1 text-sm">Saved address
              <select className={field} value={delivery.id} onChange={event => {
                const chosen = customer.addresses.find(item => item.id === event.target.value);
                setAddress(chosen ?? { ...emptyAddress(), name: customer.name });
              }}>
                <option value="">Use another address</option>
                {customer.addresses.map(item => <option key={item.id} value={item.id}>{item.label} · {item.street}</option>)}
              </select>
            </label>}
            <AddressFields address={delivery} onChange={next => setAddress({ ...next, id: '' })} />
            <label className="mt-3 flex items-center gap-2 text-sm">
              <input type="checkbox" checked={saveAddress} onChange={event => setSaveAddress(event.target.checked)} /> Save this address
            </label>
          </section>
          <fieldset className="grid gap-2 border-t border-white/20 pt-4">
            <legend className="font-bebas text-3xl uppercase">Shipping</legend>
            <label className="flex gap-2 text-sm"><input type="radio" name="speed" checked={speed === 'standard'} onChange={() => setSpeed('standard')} /> Standard · 3–5 business days · {money(store.settings.shipping)}</label>
            <label className="flex gap-2 text-sm"><input type="radio" name="speed" checked={speed === 'express'} onChange={() => setSpeed('express')} /> Express · 1–2 business days · {money(store.settings.shipping + 500)}</label>
          </fieldset>
          <section aria-labelledby="payment-heading" className="border-t border-white/20 pt-4">
            <h2 id="payment-heading" className="mb-3 font-bebas text-3xl uppercase">Test payment</h2>
            <label className="grid gap-1 text-sm">Payment result
              <select className={field} value={scenario} disabled={!!unknown} onChange={event => { setScenario(event.target.value as PaymentScenario); setError(''); }}>
                <option value="approved">Approved</option><option value="declined">Declined</option>
                <option value="pending">Pending</option><option value="expired">Expired</option><option value="unknown">Unknown result</option>
              </select>
            </label>
          </section>
        </div>
        <aside className="self-start border-y border-white/20 py-5">
          <h2 className="mb-4 font-bebas text-3xl uppercase">Review order</h2>
          <ul className="grid gap-2 border-b border-white/20 pb-3 text-sm">
            {rows.map(row => <li key={row.sku} className="flex justify-between gap-3">
              <span>{row.product?.name ?? row.sku} × {row.quantity}</span><span>{money((row.product?.price ?? row.price) * row.quantity)}</span>
            </li>)}
          </ul>
          <dl className="my-4 grid gap-2 text-sm">
            {[['Subtotal', currentTotals.subtotal], ['Shipping', currentTotals.shipping], ['Tax · Preview', currentTotals.tax], ['Total', currentTotals.total]].map(([label, value]) =>
              <div key={label} className="flex justify-between"><dt>{label}</dt><dd>{money(Number(value))}</dd></div>)}
          </dl>
          {!currentTotals.valid && <p role="alert" className="mb-3 text-sm text-red-200">Items or prices changed. Review your cart.</p>}
          <FormAlert variant="error" message={error} />
          {unknown && (
            <details className="mt-3 text-sm">
              <summary className="cursor-pointer">Review payment result</summary>
              <p className="my-2 text-white/75">The preview provider did not confirm a charge. In the live flow, the payment service must reconcile this attempt first.</p>
              <button type="button" className={secondary} onClick={() => {
                update(state => {
                  return { ...state, transactions: state.transactions.map(item => item.id === unknown ? { ...item, status: 'Failed', reason: 'No payment captured' } : item) };
                });
                setScenario('approved'); setError('');
              }}>Simulate no payment captured</button>
            </details>
          )}
          <button type="submit" className={primary + ' mt-4 w-full'} disabled={!currentTotals.valid || !!unknown}>Place test order</button>
          <button type="button" onClick={() => openPanel('cart')} className={textLink + ' mt-4 block min-h-11 w-full text-center text-sm'}>Back to cart</button>
        </aside>
      </form>}
    </CommercePreview>
  );
}
