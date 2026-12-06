'use client';

import { useState } from 'react';
import { isSellable, maxQuantity, money, productSku } from '../../lib/commerce/model';
import { updateCart } from '../../lib/commerce/preview';
import { useCommerce, useCommerceEnabled } from './useCommerce';
import { useStorePanels } from './StorePanels';
import { primary, field, textLink } from './styles';

export default function AddToCart({ category, slug, sku }: { category: string; slug: string; sku?: string }) {
  const enabled = useCommerceEnabled();
  const openPanel = useStorePanels();
  const store = useCommerce();
  const [selection, select] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [notice, setNotice] = useState('');
  if (!enabled) return null;
  const original = store.products.find(item => item.sku === (sku ?? productSku(category, slug)));
  const variants = store.products.filter(product => product.category === (original?.category ?? category) && product.slug === slug && isSellable(product, store.categories));
  const product = variants.find(item => item.sku === (selection || sku)) ?? variants[0];
  if (!product) return <p className="mt-8 text-sm text-white/70">Unavailable in the preview store.</p>;
  const available = Math.max(0, Math.min(maxQuantity, product.stock) - (store.cart.find(item => item.sku === product.sku)?.quantity ?? 0));

  return (
    <section className="mt-8 border-y border-white/20 py-5" aria-label="Buy from PRIME">
      <p className="text-sm text-white/70">{product.pack} · {money(product.price)} · {product.stock ? 'In stock' : 'Sold out'}</p>
      <div className="mt-3 flex flex-wrap items-end gap-3">
        {variants.length > 1 && <label className="grid gap-1 text-sm">Pack
          <select className={field} value={product.sku} onChange={event => { select(event.target.value); setQuantity(1); setNotice(''); }}>
            {variants.map(item => <option key={item.sku} value={item.sku}>{item.pack} · {money(item.price)}</option>)}
          </select>
        </label>}
        <label className="grid w-24 gap-1 text-sm">Quantity
          <input className={field} type="number" min={1} max={Math.max(1, available)} value={quantity || ''} onChange={event => setQuantity(event.target.valueAsNumber || 0)} disabled={!available} />
        </label>
        <button type="button" className={primary} disabled={!Number.isInteger(quantity) || quantity < 1 || quantity > available}
          onClick={() => {
            const result = updateCart(product.sku, quantity, 'add');
            setNotice(result);
            if (result === 'Added to cart.') openPanel('cart');
          }}>Add to cart</button>
      </div>
      <p role="status" className="mt-3 text-sm text-white/75">
        {notice || (!available && product.stock > 0 ? 'The available quantity is already in your cart.' : '')}
        {notice === 'Added to cart.' && <> <button type="button" className={textLink} onClick={() => openPanel('cart')}>View cart</button></>}
      </p>
    </section>
  );
}
