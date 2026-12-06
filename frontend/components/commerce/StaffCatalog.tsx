'use client';

import { useState, type FormEvent } from 'react';
import { money, type Category, type Product, type Visibility } from '../../lib/commerce/model';
import { archiveCategory, archiveProduct, saveProduct } from '../../lib/commerce/staff';
import { FilterBar, FilterSearch, FilterSelect, dateRanges, optionsFor, withinDays } from './AdminFilters';
import { PreviewSection } from './CommercePreview';
import { field, primary, secondary } from './styles';

const newProduct: Product = {
  sku: '', name: '', pack: '', price: 0, stock: 0, image: '', category: 'Hydration',
  slug: '', description: '', visibility: 'Draft',
};

function ProductEditor({ product, groups, categories, close, onSaved }: {
  product?: Product;
  groups: Product[];
  categories: Category[];
  close: () => void;
  onSaved: (message: string) => void;
}) {
  const values = product ?? newProduct;
  const [error, setError] = useState('');
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = new FormData(event.currentTarget);
    const value = (name: string) => String(input.get(name) ?? '').trim();
    const sku = product?.sku ?? value('sku').toUpperCase();
    const group = groups.find(item => item.sku === value('group'));
    const result = saveProduct({
      ...values, sku, name: value('name'), pack: value('pack'),
      category: group?.category ?? value('category'), visibility: value('visibility') as Visibility,
      price: Math.round(Number(input.get('price')) * 100), stock: Number(input.get('stock')),
      description: value('description'), image: value('image'),
      slug: group?.slug ?? product?.slug ?? sku.toLowerCase(),
    }, product?.sku);
    if (result === 'Product saved.') onSaved(result);
    else setError(result);
  }
  return (
    <form onSubmit={submit} className="grid gap-4 border border-white/20 p-4 sm:grid-cols-2">
      <label className="grid gap-1 text-sm">Product name
        <input className={field} name="name" defaultValue={values.name} required maxLength={90} />
      </label>
      <label className="grid gap-1 text-sm">SKU
        <input className={field} name="sku" defaultValue={values.sku} readOnly={!!product} required pattern="[a-zA-Z0-9\-]+" maxLength={50} />
      </label>
      <label className="grid gap-1 text-sm">Pack
        <input className={field} name="pack" defaultValue={values.pack} required maxLength={50} />
      </label>
      <label className="grid gap-1 text-sm">Category
        <select className={field} name="category" defaultValue={product?.category ?? categories[0]?.id} required>{categories.map(value => <option key={value.id} value={value.id}>{value.name}</option>)}</select>
      </label>
      {!product && <label className="grid gap-1 text-sm sm:col-span-2">Product group
        <select className={field} name="group">
          <option value="">New standalone product</option>
          {groups.map(group => <option value={group.sku} key={group.sku}>{group.name} · {categories.find(item => item.id === group.category)?.name}</option>)}
        </select>
      </label>}
      <label className="grid gap-1 text-sm">Price in USD
        <input className={field} type="number" name="price" min="0.01" max="9999.99" step="0.01" defaultValue={values.price ? values.price / 100 : ''} required />
      </label>
      <label className="grid gap-1 text-sm">Stock on hand
        <input className={field} type="number" name="stock" min="0" max="1000000" step="1" defaultValue={values.stock} required />
      </label>
      <label className="grid gap-1 text-sm">Visibility
        <select className={field} name="visibility" defaultValue={values.visibility}><option>Draft</option><option>Active</option></select>
      </label>
      <label className="grid gap-1 text-sm">Local image path
        <input className={field} name="image" defaultValue={values.image} placeholder="/images/hydration/blue-raspberry.svg" />
      </label>
      <label className="grid gap-1 text-sm sm:col-span-2">Description
        <textarea className={field} name="description" defaultValue={values.description} maxLength={800} rows={3} />
      </label>
      {error && <p role="alert" className="text-sm text-red-200 sm:col-span-2">{error}</p>}
      <div className="flex flex-wrap gap-2 sm:col-span-2">
        <button className={primary} type="submit">Save product</button>
        <button className={secondary} type="button" onClick={close}>Cancel edit</button>
      </div>
    </form>
  );
}

export default function StaffCatalog({ products, lowStock, categories, queue }: { products: Product[]; lowStock: number; categories: Category[]; queue: string }) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState(queue === 'low-stock' ? 'Low stock' : '');
  const [categoryId, setCategoryId] = useState('');
  const available = categories.filter(item => item.visibility !== 'Archived');
  const [editing, setEditing] = useState('');
  const [confirmArchive, setConfirmArchive] = useState('');
  const [message, setMessage] = useState('');
  const matches = products.filter(item => item.visibility !== 'Archived'
    && (!categoryId || item.category === categoryId)
    && (!filter || (filter === 'Low stock' ? item.visibility === 'Active' && item.stock <= lowStock : filter === 'Out of stock' ? item.visibility === 'Active' && item.stock === 0 : item.visibility === filter))
    && (item.name + ' ' + item.pack + ' ' + item.sku).toLowerCase().includes(search.trim().toLowerCase()));
  const groups = Array.from(new Map(products.filter(item => item.visibility !== 'Archived').map(item => [item.category + '/' + item.slug, item])).values());
  const onSaved = (result: string) => { setEditing(''); setMessage(result); };

  return <PreviewSection id="products" title="Products and stock">
      <FilterBar count={matches.length} reset={search || filter || categoryId ? () => { setSearch(''); setFilter(''); setCategoryId(''); } : undefined}>
        <FilterSearch label="Search products" value={search} onChange={setSearch} />
        <FilterSelect label="Category" value={categoryId} onChange={setCategoryId} options={[[ '', 'All categories'], ...available.map(item => [item.id, item.name] as const)]} />
        <FilterSelect label="Product status" value={filter} onChange={setFilter} options={optionsFor('All products', ['Active', 'Draft', 'Low stock', 'Out of stock'])} />
        <button className={primary} disabled={!available.length} onClick={() => setEditing('new')}>Add product</button>
      </FilterBar>
      {message && <p className="mb-3 text-sm text-white/80" role="status">{message}</p>}
      {editing === 'new' && <ProductEditor categories={available} groups={groups} close={() => setEditing('')} onSaved={onSaved} />}
      {matches.length ? <ul className="divide-y divide-white/15">
        {matches.map(item => <li className="py-3" key={item.sku}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-semibold">{item.name} · {item.pack}</p>
              <p className="mt-1 text-sm text-white/65">{item.sku} · {categories.find(category => category.id === item.category)?.name ?? item.category} · {money(item.price)} · {item.stock} available · {item.visibility}
                {item.stock <= lowStock && <span className="text-amber-200"> · {item.stock === 0 ? 'Out of stock' : 'Low stock'}</span>}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button className={secondary} aria-label={'Edit ' + item.name + ' ' + item.pack} onClick={() => { setEditing(item.sku); setConfirmArchive(''); }}>Edit</button>
              <button className={secondary} onClick={() => setConfirmArchive(item.sku)}>Archive</button>
            </div>
          </div>
          {editing === item.sku && <div className="mt-3"><ProductEditor product={item} categories={available} groups={groups} close={() => setEditing('')} onSaved={onSaved} /></div>}
          {confirmArchive === item.sku && <div className="mt-3 flex flex-wrap items-center gap-3 border border-white/20 p-3">
            <p className="text-sm">Remove {item.name} from the shop and move it to Trash?</p>
            <button className={primary} onClick={() => { archiveProduct(item.sku, true); setConfirmArchive(''); onSaved('Product moved to Trash.'); }}>Confirm archive</button>
            <button className={secondary} onClick={() => setConfirmArchive('')}>Keep product</button>
          </div>}
        </li>)}
      </ul> : <p className="text-white/65">No products match these filters.</p>}
  </PreviewSection>;
}

export function StaffTrash({ products, categories, today }: { products: Product[]; categories: Category[]; today: string }) {
  const [message, setMessage] = useState('');
  const [search, setSearch] = useState('');
  const [type, setType] = useState('');
  const [date, setDate] = useState('');
  const query = search.trim().toLowerCase();
  const archived = type === 'Categories' ? [] : products.filter(item => item.visibility === 'Archived' && withinDays(item.archivedAt, date, today)
    && [item.name, item.sku, categories.find(category => category.id === item.category)?.name].join(' ').toLowerCase().includes(query));
  const archivedCategories = type === 'Products' ? [] : categories.filter(item => item.visibility === 'Archived' && withinDays(item.archivedAt, date, today) && item.name.toLowerCase().includes(query));

  return <PreviewSection id="trash" title="Trash">
      <FilterBar count={archived.length + archivedCategories.length} reset={search || type || date ? () => { setSearch(''); setType(''); setDate(''); } : undefined}>
        <FilterSearch label="Search trash" value={search} onChange={setSearch} />
        <FilterSelect label="Record type" value={type} onChange={setType} options={optionsFor('All records', ['Products', 'Categories'])} />
        <FilterSelect label="Archived date" value={date} onChange={setDate} options={dateRanges} />
      </FilterBar>
      {message && <p className="mb-3 text-sm text-white/80" role="status">{message}</p>}
      {archived.length || archivedCategories.length ? <ul className="divide-y divide-white/15">
        {archived.map(item => <li className="flex flex-wrap items-center justify-between gap-3 py-3" key={item.sku}>
          <p>{item.name} · {item.pack} <span className="text-sm text-white/65">{item.sku}{item.archivedAt && ' · ' + item.archivedAt.slice(0, 10)}</span></p>
          {categories.some(category => category.id === item.category && category.visibility !== 'Archived') ? <button className={secondary} onClick={() => { archiveProduct(item.sku, false); setMessage('Product restored as draft.'); }}>Restore as draft</button> : <p className="text-sm text-white/65">Restore its category first.</p>}
        </li>)}
        {archivedCategories.map(item => <li className="flex flex-wrap items-center justify-between gap-3 py-3" key={item.id}>
          <p>{item.name} <span className="text-sm text-white/65">Category · {item.archivedAt?.slice(0, 10)}</span></p>
          <button className={secondary} onClick={() => setMessage(archiveCategory(item.id, false))}>Restore category</button>
        </li>)}
      </ul> : <p className="text-white/65">No archived records match these filters.</p>}
  </PreviewSection>;
}
