'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShoppingBag } from '@phosphor-icons/react';
import { useState } from 'react';
import { cartRows, money, productPath, quote } from '../../lib/commerce/model';
import { acceptCartPrices, updateCart } from '../../lib/commerce/preview';
import CheckoutAuthDialog from './CheckoutAuthDialog';
import { field, primary, secondary, textLink } from './styles';
import { useCommerce } from './useCommerce';

export default function CartView({ onClose }: { onClose: () => void }) {
  const store = useCommerce();
  const router = useRouter();
  const [auth, setAuth] = useState(false);
  const [message, setMessage] = useState('');
  const rows = cartRows(store);
  const totals = quote(store, 'standard');

  function proceed() {
    onClose();
    router.push('/checkout');
  }

  return <>
    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-7">
      {rows.length === 0 ? <div className="grid justify-items-start gap-4 border border-white/15 bg-white/[0.04] p-6">
        <ShoppingBag size={28} className="text-white/75" aria-hidden="true" />
        <p className="text-lg font-semibold">Your cart is empty.</p>
        <Link className={primary} href="/shop" onClick={onClose}>Browse flavors</Link>
      </div> : <>
        {store.cartNotice && <p role="status" className="mb-4 text-sm text-white/75">{store.cartNotice}</p>}
        <ul className="divide-y divide-white/15">
          {rows.map(row => (
            <li key={row.sku} className="flex gap-4 py-4 first:pt-0">
              <div className="grid size-16 shrink-0 place-items-center bg-white/5">
                {row.product?.image && <Image src={row.product.image} alt="" width={52} height={52} className="size-12 object-contain" />}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-start justify-between gap-x-3">
                  {row.product && row.limit > 0 ? <Link href={productPath(row.product)} onClick={onClose} className={textLink}>{row.product.name}</Link> : <span>{row.product?.name ?? row.sku}</span>}
                  <strong>{money((row.product?.price ?? row.price) * row.quantity)}</strong>
                </div>
                <p className="mt-1 text-sm text-white/70">{row.product?.pack ?? 'Unavailable'} · {money(row.product?.price ?? row.price)} each</p>
                {row.quantity > row.limit && <p className="mt-1 text-sm text-red-200">{row.limit ? 'Only ' + row.limit + ' available.' : 'This item is unavailable.'}</p>}
                {row.changed && <p className="mt-1 text-sm text-amber-200">Price changed from {money(row.price)}.</p>}
                <div className="mt-3 flex flex-wrap items-end gap-x-4">
                  <label className="grid w-20 gap-1 text-xs text-white/75">Quantity
                    <select className={field} aria-label={'Quantity for ' + (row.product?.name ?? row.sku)} value={row.quantity} disabled={!row.limit}
                      onChange={event => setMessage(updateCart(row.sku, Number(event.target.value)))}>
                      {row.quantity > row.limit && <option value={row.quantity} disabled>{row.quantity}</option>}
                      {Array.from({ length: row.limit }, (_, index) => <option key={index + 1} value={index + 1}>{index + 1}</option>)}
                    </select>
                  </label>
                  <button type="button" className={textLink + ' min-h-11 text-sm'} aria-label={'Remove ' + (row.product?.name ?? row.sku)} onClick={() => {
                    updateCart(row.sku, 0);
                    setMessage('Item removed.');
                  }}>Remove</button>
                </div>
              </div>
            </li>
          ))}
        </ul>
        {rows.some(row => row.changed) && <button type="button" className={secondary + ' mt-4'} onClick={acceptCartPrices}>Accept updated prices</button>}
      </>}
      <p role="status" className="mt-3 text-sm text-white/70">{message}</p>
    </div>
    {rows.length > 0 && <footer className="shrink-0 border-t border-white/15 bg-[#202020] px-5 py-5 sm:px-7">
      <p className="flex items-center justify-between gap-4"><span>Subtotal</span><strong className="text-lg">{money(totals.subtotal)}</strong></p>
      <p className="mt-1 text-sm text-white/70">Shipping and taxes are reviewed at checkout.</p>
      <button type="button" className={primary + ' mt-4 w-full'} disabled={!totals.valid} onClick={() => store.customer ? proceed() : setAuth(true)}>Checkout</button>
    </footer>}
    {auth && <CheckoutAuthDialog onClose={() => setAuth(false)} onSignedIn={proceed} />}
  </>;
}
