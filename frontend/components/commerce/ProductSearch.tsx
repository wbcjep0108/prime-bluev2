'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, MagnifyingGlass } from '@phosphor-icons/react';
import { useState } from 'react';
import { initialStore, isSellable, productPath } from '../../lib/commerce/model';
import { field } from './styles';
import { useCommerce, useCommerceEnabled } from './useCommerce';

export default function ProductSearch({ onClose }: { onClose: () => void }) {
  const store = useCommerce();
  const enabled = useCommerceEnabled();
  const [query, setQuery] = useState('');
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const source = enabled ? store : initialStore;
  const activeProducts = source.products.filter(product => isSellable(product, source.categories));
  const categoryName = (id: string) => source.categories.find(item => item.id === id)?.name ?? id;
  const matches = activeProducts.filter(product => {
    const searchable = [product.name, categoryName(product.category), product.pack].join(' ').toLowerCase();
    return words.every(word => searchable.includes(word));
  });
  const results = matches.slice(0, words.length ? 12 : 5);

  return <>
    <div role="search" className="shrink-0 px-5 pt-5 sm:px-7">
      <label className="block text-sm font-medium" htmlFor="store-search">Search products</label>
      <div className="relative mt-2">
        <MagnifyingGlass className="pointer-events-none absolute left-3 top-3.5 text-white/60" size={19} aria-hidden="true" />
        <input id="store-search" data-drawer-focus type="search" placeholder="Try Blue Raspberry or Energy" autoComplete="off"
          className={field + ' pl-10'} value={query} onChange={event => setQuery(event.target.value)} />
      </div>
    </div>
    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-6 sm:px-7">
      <p aria-live="polite" className="mb-2 mt-6 text-xs font-semibold uppercase tracking-widest text-white/75">
        {words.length ? (results.length < matches.length ? 'Showing ' + results.length + ' of ' : '') + matches.length + (matches.length === 1 ? ' result' : ' results') : 'Explore products'}
      </p>
      {results.length === 0 && <p className="border-t border-white/15 pt-4 text-sm text-white/75">Try a different flavor or product category.</p>}
      <ul className="divide-y divide-white/15 border-y border-white/15">
        {results.map(product => <li key={product.sku}>
          <Link href={productPath(product)} onClick={onClose} className="flex min-h-16 items-center gap-3 px-1 py-2.5 hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-white">
            <span className="grid size-12 shrink-0 place-items-center bg-white/5">
              {product.image && <Image src={product.image} alt="" width={42} height={42} className="size-10 object-contain" />}
            </span>
            <span className="min-w-0 flex-1"><span className="block font-semibold">{product.name}</span><span className="block text-sm text-white/65">{categoryName(product.category)} · {product.pack}</span></span>
            <ArrowUpRight size={17} aria-hidden="true" className="shrink-0" />
          </Link>
        </li>)}
      </ul>
    </div>
  </>;
}
