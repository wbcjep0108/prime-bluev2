'use client';

import { useState, type FormEvent } from 'react';
import { archiveCategory, moveCategory, saveCategory } from '../../lib/commerce/staff';
import type { Category, Product } from '../../lib/commerce/model';
import { FilterBar, FilterSearch, FilterSelect, optionsFor } from './AdminFilters';
import { PreviewSection } from './CommercePreview';
import { field, primary, secondary } from './styles';

export default function StaffCategories({ categories, products }: { categories: Category[]; products: Product[] }) {
  const [search, setSearch] = useState('');
  const [visibility, setVisibility] = useState('');
  const [editor, setEditor] = useState<string>();
  const [confirm, setConfirm] = useState<string>();
  const [status, setStatus] = useState('');
  const available = categories.filter(category => category.visibility !== 'Archived');
  const rows = available.filter(category => (!visibility || visibility === category.visibility) && category.name.toLowerCase().includes(search.trim().toLowerCase()));
  const editing = available.find(category => category.id === editor);

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const result = saveCategory(String(form.get('name') ?? ''), form.get('visibility') === 'Hidden' ? 'Hidden' : 'Visible', editing?.id);
    setStatus(result);
    if (result === 'Category saved.') setEditor(undefined);
  }

  return <PreviewSection id="categories" title="Categories">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-white/75">Organize products and set the order of the Shop filters.</p>
      <button type="button" className={primary} onClick={() => { setStatus(''); setEditor('new'); }}>Add category</button>
    </div>
    {editor && <form onSubmit={save} key={editor} className="mb-5 grid gap-3 border border-white/20 p-4 sm:grid-cols-2">
      <label className="grid gap-1 text-sm">Category name<input className={field} name="name" required maxLength={40} defaultValue={editing?.name} /></label>
      <label className="grid gap-1 text-sm">Shop visibility<select className={field} name="visibility" defaultValue={editing?.visibility ?? 'Visible'}><option>Visible</option><option>Hidden</option></select></label>
      <div className="flex flex-wrap gap-2 sm:col-span-2">
        <button type="submit" className={primary}>Save category</button>
        <button type="button" className={secondary} onClick={() => setEditor(undefined)}>Cancel</button>
      </div>
    </form>}
    {status && <p role="status" className="mb-4 text-sm">{status}</p>}
    <FilterBar count={rows.length} reset={search || visibility ? () => { setSearch(''); setVisibility(''); } : undefined}>
      <FilterSearch label="Search categories" value={search} onChange={setSearch} />
      <FilterSelect label="Visibility" value={visibility} onChange={setVisibility} options={optionsFor('All categories', ['Visible', 'Hidden'])} />
    </FilterBar>
    {rows.length ? <ul className="divide-y divide-white/15">
      {rows.map(category => {
        const index = available.indexOf(category);
        const count = products.filter(product => product.category === category.id && product.visibility !== 'Archived').length;
        return <li key={category.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
          <div><p className="font-semibold">{category.name}</p><p className="text-sm text-white/65">{category.visibility} · {count} {count === 1 ? 'product' : 'products'}</p></div>
          <div className="flex flex-wrap gap-2">
            <button className={secondary} aria-label={'Move ' + category.name + ' up'} disabled={index === 0} onClick={() => moveCategory(category.id, -1)}>Up</button>
            <button className={secondary} aria-label={'Move ' + category.name + ' down'} disabled={index === available.length - 1} onClick={() => moveCategory(category.id, 1)}>Down</button>
            <button className={secondary} aria-label={'Edit ' + category.name} onClick={() => { setStatus(''); setEditor(category.id); }}>Edit</button>
            <button className={secondary} aria-label={'Archive ' + category.name} onClick={() => { setStatus(''); setConfirm(category.id); }}>Archive</button>
          </div>
          {confirm === category.id && <div className="flex w-full flex-wrap items-center gap-3 border border-white/15 p-3">
            <p className="text-sm">{count ? 'Move the products in this category before archiving.' : 'Move ' + category.name + ' to Trash?'}</p>
            {!count && <button className={primary} onClick={() => { setStatus(archiveCategory(category.id, true)); setConfirm(undefined); }}>Confirm archive</button>}
            <button className={secondary} onClick={() => setConfirm(undefined)}>{count ? 'Close' : 'Keep category'}</button>
          </div>}
        </li>;
      })}
    </ul> : <p className="text-sm text-white/70">No categories match these filters.</p>}
  </PreviewSection>;
}
