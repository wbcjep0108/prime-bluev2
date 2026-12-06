'use client';

import Image from 'next/image';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { isSellable } from '../../lib/commerce/model';
import AddToCart from './AddToCart';
import { CommercePreview } from './CommercePreview';
import { secondary } from './styles';
import { useCommerce } from './useCommerce';

export default function PreviewProduct() {
  const search = useSearchParams();
  const { products, categories } = useCommerce();
  const item = products.find(product => product.sku === search.get('sku') && isSellable(product, categories));

  return <CommercePreview title={item?.name ?? 'Product unavailable'} links={[]}>
    <div className="py-6">
      {item && <div className="grid items-center gap-6 md:grid-cols-2">
        {item.image && <Image src={item.image} alt={item.name} width={320} height={320} className="max-h-72 w-full object-contain" />}
        <div>
          <p className="text-sm text-white/70">{categories.find(category => category.id === item.category)?.name}</p>
          <p className="mt-3">{item.description}</p>
          <AddToCart category={item.category} slug={item.slug} sku={item.sku} />
        </div>
      </div>}
      <Link href="/shop" className={secondary + ' mt-5'}>Back to shop</Link>
    </div>
  </CommercePreview>;
}
