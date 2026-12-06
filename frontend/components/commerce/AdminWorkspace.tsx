'use client';

import { useState, useSyncExternalStore, type FormEvent } from 'react';
import { ArrowUpRight, ClockCounterClockwise, Package, Receipt, ShoppingBag, Truck } from '@phosphor-icons/react';
import { appendLog, money, type Settings } from '../../lib/commerce/model';
import { update } from '../../lib/commerce/preview';
import AdminChart from './AdminChart';
import { AdminActivity, AdminTransactions, needsPaymentReview } from './AdminRecords';
import { dateRanges, FilterBar, FilterSearch, FilterSelect, optionsFor, withinDays } from './AdminFilters';
import StaffCategories from './StaffCategories';
import AdminShell, { useAdminLocation } from './AdminShell';
import { PreviewSection } from './CommercePreview';
import StaffCatalog, { StaffTrash } from './StaffCatalog';
import StaffOrders from './StaffOrders';
import { field, primary, secondary, textLink } from './styles';
import { useCommerce } from './useCommerce';

function SettingsForm({ settings }: { settings: Settings }) {
  const [message, setMessage] = useState('');

  function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    update(state => appendLog({
      ...state,
      settings: {
        ...state.settings,
        lowStock: Number(values.get('lowStock')),
        shipping: Math.round(Number(values.get('shipping')) * 100),
        supportEmail: String(values.get('supportEmail')).trim(),
      },
    }, 'Updated store settings', 'Settings'));
    setMessage('Store settings saved.');
  }

  function addStaff(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const email = String(values.get('email')).trim().toLowerCase();
    const role = String(values.get('role'));
    let saved = false;
    update(state => {
      if (state.settings.staff.some(member => member.email === email)) return state;
      saved = true;
      return appendLog({ ...state, settings: { ...state.settings, staff: [...state.settings.staff, { email, role }] } }, 'Added staff role', email);
    });
    if (saved) form.reset();
    setMessage(saved ? 'Staff role added to the preview.' : 'This email already has a staff role.');
  }

  return <div className="grid gap-8 md:grid-cols-2">
    <form onSubmit={saveSettings} className="grid content-start gap-3">
      <label className="grid gap-1 text-sm">Low-stock threshold<input className={field} type="number" name="lowStock" min="0" max="1000000" defaultValue={settings.lowStock} required /></label>
      <label className="grid gap-1 text-sm">Standard shipping in USD<input className={field} name="shipping" type="number" min="0" max="10000" step=".01" defaultValue={settings.shipping / 100} required /></label>
      <label className="grid gap-1 text-sm">Support email<input className={field} name="supportEmail" type="email" defaultValue={settings.supportEmail} required /></label>
      <button className={primary + ' justify-self-start'} type="submit">Save settings</button>
      {message && <p role="status" className="text-sm text-white/80">{message}</p>}
    </form>
    <section aria-labelledby="staff-roles">
      <h3 id="staff-roles" className="font-bebas text-2xl">Staff roles</h3>
      <ul className="my-3 divide-y divide-white/15">
        {settings.staff.map(member => <li className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm" key={member.email}>
          <span>{member.email} · {member.role}</span>
          {member.role !== 'Owner' && <button className={secondary} onClick={() => {
            update(state => appendLog({ ...state, settings: { ...state.settings, staff: state.settings.staff.filter(item => item.email !== member.email) } }, 'Removed staff role', member.email));
            setMessage('Staff role removed.');
          }}>Remove role</button>}
        </li>)}
      </ul>
      <form onSubmit={addStaff} className="grid gap-3">
        <label className="grid gap-1 text-sm">Sample staff email<input className={field} type="email" name="email" required /></label>
        <label className="grid gap-1 text-sm">Role<select className={field} name="role"><option>Catalog</option><option>Fulfillment</option><option>Finance</option><option>Support</option></select></label>
        <button className={secondary + ' justify-self-start'} type="submit">Add role</button>
      </form>
    </section>
  </div>;
}

const subscribeToDate = () => () => {};
const readDate = () => new Date().toISOString().slice(0, 10);
const serverDate = () => '';

export default function AdminWorkspace({ onSignOut }: { onSignOut: () => void }) {
  const store = useCommerce();
  const { active, orderId, queue } = useAdminLocation();
  const [period, setPeriod] = useState('');
  const today = useSyncExternalStore(subscribeToDate, readDate, serverDate);
  const [customerSearch, setCustomerSearch] = useState('');
  const [customerOrderFilter, setCustomerOrderFilter] = useState('');
  const customerOrders = new Set(store.orders.map(order => order.customer));
  const recentOrders = store.orders.filter(order => withinDays(order.date, period, today));
  const recentTransactions = store.transactions.filter(item => withinDays(item.date, period, today));
  const metrics = [
    ['Open orders', recentOrders.filter(order => order.fulfillment === 'Unfulfilled' || order.fulfillment === 'Packed').length, 'orders?queue=open', ShoppingBag],
    ['Ready to ship', recentOrders.filter(order => order.fulfillment === 'Packed').length, 'orders?queue=ready', Truck],
    ['Low-stock products', store.products.filter(item => item.visibility === 'Active' && item.stock <= store.settings.lowStock).length, 'products?queue=low-stock', Package],
    ['Returns to review', recentOrders.filter(order => order.returnStatus === 'Requested').length, 'orders?queue=returns', ClockCounterClockwise],
    ['Payments to review', recentTransactions.filter(needsPaymentReview).length, 'transactions?queue=payment-review', Receipt],
  ] as const;
  const customers = Object.values(store.profiles).filter(person => (!customerOrderFilter || customerOrders.has(person.email) === (customerOrderFilter === 'With orders'))
    && [person.name, person.email, person.phone].join(' ').toLowerCase().includes(customerSearch.trim().toLowerCase()));

  return <AdminShell active={active} onSignOut={onSignOut}>
    {active === 'dashboard' && <PreviewSection id="dashboard" title="Dashboard">
      <div className="max-w-xs"><FilterSelect label="Dashboard date range" value={period} onChange={setPeriod} options={dateRanges} /></div>
      <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {metrics.map(([label, count, href, Icon]) => <div key={label} className="group grid content-start gap-3 border border-white/15 bg-[#222222] p-3.5 sm:p-4">
          <dt>
            <a className="flex min-h-11 items-center justify-between gap-2 text-sm font-medium text-white hover:underline focus-visible:outline-2 focus-visible:outline-white" href={'#' + href}>
              <span>{label}</span><ArrowUpRight aria-hidden="true" size={15} className="shrink-0 text-white/70" />
            </a>
          </dt>
          <dd className="flex items-end justify-between gap-3 font-bebas text-5xl leading-none">
            {count}<Icon aria-hidden="true" size={21} className="mb-1 text-white/70" />
          </dd>
        </div>)}
      </dl>
      <AdminChart orders={recentOrders} transactions={store.transactions} days={period} today={today} />
      <div className="mt-7 border border-white/15 bg-[#121212] px-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-x-4 border-b border-white/15 py-3">
          <h3 className="font-bebas text-2xl uppercase">Recent orders</h3>
          <a href="#orders" className={textLink + ' inline-flex min-h-11 items-center text-sm'}>All orders</a>
        </div>
        {recentOrders.length ? <ul className="divide-y divide-white/15">
          {recentOrders.slice(0, 4).map(order => <li key={order.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 py-2 text-sm sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
            <a className={textLink + ' inline-flex min-h-11 items-center'} href={'#staff-' + order.id}>{order.id}</a>
            <span className="text-right text-white/70 sm:text-left">{order.fulfillment}</span>
            <span className="col-span-2 pb-2 text-white/70 sm:col-span-1 sm:pb-0">{money(order.total)}</span>
          </li>)}
        </ul> : <p className="py-5 text-sm text-white/70">No orders in this date range.</p>}
      </div>
    </PreviewSection>}
    {active === 'products' && <StaffCatalog key={queue} products={store.products} categories={store.categories} lowStock={store.settings.lowStock} queue={queue} />}
    {active === 'categories' && <StaffCategories categories={store.categories} products={store.products} />}
    {active === 'orders' && <PreviewSection id="orders" title="Orders and fulfillment">
      <StaffOrders key={queue} orders={store.orders} linkedOrderId={orderId} queue={queue} initialDate={queue ? period : ''} today={today} />
    </PreviewSection>}
    {active === 'transactions' && <AdminTransactions key={queue} records={store.transactions} queue={queue} initialDate={queue ? period : ''} today={today} />}
    {active === 'customers' && <PreviewSection id="customers" title="Customers and support">
      <FilterBar count={customers.length} reset={customerSearch || customerOrderFilter ? () => { setCustomerSearch(''); setCustomerOrderFilter(''); } : undefined}>
        <FilterSearch label="Search customers" value={customerSearch} onChange={setCustomerSearch} />
        <FilterSelect label="Order history" value={customerOrderFilter} onChange={setCustomerOrderFilter} options={optionsFor('All customers', ['With orders', 'Without orders'])} />
      </FilterBar>
      {customers.length ? <ul className="divide-y divide-white/15">
        {customers.map(person => {
          const orders = store.orders.filter(order => order.customer === person.email);
          return <li className="py-3 text-sm" key={person.email}>
            <p className="font-semibold">{person.name} <span className="font-normal text-white/65">· {person.email}</span></p>
            <p className="mt-2 flex flex-wrap gap-3">{orders.length ? orders.map(order => <a className={textLink} href={'#staff-' + order.id} key={order.id}>{order.id}</a>) : 'No orders yet.'}</p>
          </li>;
        })}
      </ul> : <p className="text-white/65">No customers match this search.</p>}
      <p className="mt-3 text-sm text-white/75">Support contact <a className={textLink} href={'mailto:' + store.settings.supportEmail}>{store.settings.supportEmail}</a></p>
    </PreviewSection>}
    {active === 'logs' && <AdminActivity records={store.activity} today={today} />}
    {active === 'trash' && <StaffTrash products={store.products} categories={store.categories} today={today} />}
    {active === 'settings' && <PreviewSection id="settings" title="Settings">
      <SettingsForm settings={store.settings} />
    </PreviewSection>}
  </AdminShell>;
}
