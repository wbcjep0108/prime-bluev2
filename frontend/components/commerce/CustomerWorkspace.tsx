'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, House, MapPin, Package, ShoppingBag, Truck, UserCircle } from '@phosphor-icons/react';
import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from 'react';
import Navbar from '../Navbar';
import { appendLog, initialStore, money, now, sampleEmail } from '../../lib/commerce/model';
import type { Address, Customer, Order, Product } from '../../lib/commerce/model';
import { buyAgain, signIn, signOut, update } from '../../lib/commerce/preview';
import AddressFields, { emptyAddress } from './AddressFields';
import OrderDetail from './OrderDetail';
import { field, primary, secondary, textLink } from './styles';
import { useCommerce } from './useCommerce';
import AccountProfile from './AccountProfile';
import { useStorePanels } from './StorePanels';

const sections = [
  { id: 'overview', label: 'Overview', Icon: House },
  { id: 'orders', label: 'Orders', Icon: Package },
  { id: 'delivery', label: 'Delivery', Icon: Truck },
  { id: 'addresses', label: 'Addresses', Icon: MapPin },
  { id: 'profile', label: 'Profile', Icon: UserCircle },
] as const;

const accountHeading = 'font-bebas text-4xl uppercase leading-none sm:text-5xl';
const surface = 'border border-[#ffffff]/15 bg-[#171717] shadow-[0_10px_25px_#00000033]';
const muted = 'text-sm leading-relaxed text-white/70';
const smallLabel = 'text-xs font-semibold uppercase tracking-widest text-white/60';
const actionLink = textLink + ' inline-flex min-h-11 items-center gap-2 text-sm';
const formatDate = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' });

function dateLabel(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : formatDate.format(date);
}

function subscribeToLocation(listener: () => void) {
  window.addEventListener('hashchange', listener);
  return () => window.removeEventListener('hashchange', listener);
}

const readHash = () => window.location.hash.slice(1);
const readServerHash = () => '';

function DeliveryStatus({ order }: { order: Order }) {
  return <span className="inline-flex w-fit items-center gap-2 border border-[#ffffff]/20 bg-[#262626] px-2.5 py-1 text-xs font-semibold text-[#eeeeee]">
    <span aria-hidden="true" className={'size-1.5 rounded-full ' + (order.delivery === 'Delayed' ? 'bg-amber-300' : order.delivery === 'Cancelled' ? 'bg-white/50' : 'bg-[#dddddd]')} />
    {order.delivery}
  </span>;
}

function Thumbnail({ source }: { source?: string }) {
  return <div className="grid size-16 shrink-0 place-items-center border border-[#ffffff]/15 bg-[#262626] sm:size-20">
    {source ? <Image src={source} alt="" width={64} height={64} className="size-14 object-contain sm:size-16" /> : <Package size={24} aria-hidden="true" className="text-white/60" />}
  </div>;
}

function OrderItemsSummary({ order, products }: { order: Order; products: Product[] }) {
  const first = order.lines[0];
  const count = order.lines.reduce((total, item) => total + item.quantity, 0);
  return <div className="flex min-w-0 items-center gap-4">
    <Thumbnail source={products.find(item => item.sku === first?.sku)?.image} />
    <div>
      <p className="font-semibold leading-snug">{first?.name ?? 'Order ' + order.id}</p>
      <p className={muted}>{count} {count === 1 ? 'item' : 'items'} · {money(order.total)}</p>
    </div>
  </div>;
}

function EmptyState({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return <div className={surface + ' grid justify-items-start gap-4 p-6 sm:p-8'}>
    <p className={muted}>{children}</p>
    {action}
  </div>;
}

function AccountOverview({ name, newest, shipment, products }: { name: string; newest?: Order; shipment?: Order; products: Product[] }) {
  return <>
    <h2 id="account-view-heading" tabIndex={-1} className={accountHeading}>Welcome, {name}</h2>
    {shipment && <div className={'mt-6 border border-[#ffffff]/20 bg-[#222222] p-5 shadow-[0_12px_32px_#0000004d] sm:p-7'}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-4">
          <span className="grid size-11 shrink-0 place-items-center border border-[#dddddd]/25 bg-[#303030] text-[#dddddd]"><Truck size={23} aria-hidden="true" /></span>
          <div>
            <p className={smallLabel + ' text-[#dddddd]'}>Current delivery</p>
            <p className="mt-2 text-xl font-semibold">{shipment.delivery}</p>
            <p className={'mt-1 ' + muted}>Order {shipment.id}{shipment.tracking?.estimate && ' · Estimated arrival ' + dateLabel(shipment.tracking.estimate)}</p>
          </div>
        </div>
        <a className={primary} href="#delivery">Track delivery <ArrowRight size={16} aria-hidden="true" className="ml-2" /></a>
      </div>
    </div>}
    <div className="mb-3 mt-8 flex flex-wrap items-center justify-between gap-x-4">
      <h3 className="font-bebas text-3xl uppercase">Latest order</h3>
      {newest && <a className={actionLink} href="#orders">All orders <ArrowRight size={16} aria-hidden="true" /></a>}
    </div>
    {newest ? <div className={surface + ' grid gap-4 p-5 sm:p-6'}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className={muted}>Order {newest.id} · {dateLabel(newest.date)}</p>
        <DeliveryStatus order={newest} />
      </div>
      <OrderItemsSummary order={newest} products={products} />
      <a className={actionLink + ' w-fit'} href={'#' + newest.id}>View order <ArrowRight size={16} aria-hidden="true" /></a>
    </div> : <EmptyState action={<Link className={primary} href="/shop">Browse the shop</Link>}>Your orders will appear here after your first purchase.</EmptyState>}
    <div className="mt-6 grid gap-3 sm:grid-cols-2">
      <a className={secondary + ' justify-start gap-3'} href="#addresses"><MapPin size={18} aria-hidden="true" /> Saved addresses</a>
      <a className={secondary + ' justify-start gap-3'} href="#profile"><UserCircle size={18} aria-hidden="true" /> Profile settings</a>
    </div>
  </>;
}

function AccountDelivery({ orders }: { orders: Order[] }) {
  return <>
    <h2 id="account-view-heading" tabIndex={-1} className={accountHeading}>Delivery</h2>
    <div className="mt-6 space-y-4">
      {orders.length === 0 && <EmptyState action={<a className={secondary} href="#orders">View order history</a>}>You have no active deliveries.</EmptyState>}
      {orders.map(order => <section key={order.id} className={surface + ' p-5 sm:p-7'}>
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div><h3 className="text-lg font-semibold">Order {order.id}</h3>
            {order.tracking?.estimate && <p className={'mt-1 ' + muted}>Estimated arrival {dateLabel(order.tracking.estimate)}</p>}
          </div>
          <DeliveryStatus order={order} />
        </header>
        <div className="mt-5 grid gap-6 border-t border-white/15 pt-5 sm:grid-cols-2">
          <div>
            <h4 className={smallLabel}>Tracking</h4>
            {order.tracking ? <div className="mt-2 text-sm"><p>{order.tracking.carrier}</p><p className="mt-1 break-all text-white/70">{order.tracking.number}</p></div>
              : <p className={'mt-2 ' + muted}>Tracking will be available when your order ships.</p>}
          </div>
          <div>
            <h4 className={smallLabel}>Delivery updates</h4>
            <ol className="mt-3 space-y-3 border-l border-white/25 pl-4">
              {order.timeline.map((event, index) => <li key={event.date + index} className="text-sm">
                <p>{event.label}</p><time dateTime={event.date} className="text-xs text-white/65">{dateLabel(event.date)}</time>
              </li>)}
            </ol>
          </div>
        </div>
        <a className={actionLink + ' mt-4'} href={'#' + order.id}>View order <ArrowRight size={16} aria-hidden="true" /></a>
      </section>)}
    </div>
  </>;
}

function AccountAddresses({ customer, canEdit, saveProfile, onStatus }: {
  customer: Customer; canEdit: boolean;
  saveProfile: (change: (profile: Customer) => Customer) => void; onStatus: (status: string) => void;
}) {
  const [draft, setDraft] = useState<Address | null>(null);
  const [removeId, setRemoveId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const labelRef = useRef<HTMLInputElement>(null);

  const editing = draft !== null;
  const editedId = draft?.id;
  useEffect(() => {
    if (editing) labelRef.current?.focus();
  }, [editing, editedId]);

  function openEditor(address: Address) {
    setError('');
    setDraft(address);
  }

  function saveAddress(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || !canEdit) return;
    const keys = ['label', 'name', 'street', 'city', 'region', 'postal'] as const;
    if (keys.some(key => !draft[key].trim())) {
      setError('Complete all address fields.');
      return;
    }
    const address = { ...draft, id: draft.id || crypto.randomUUID() };
    keys.forEach(key => { address[key] = address[key].trim(); });
    saveProfile(profile => ({
      ...profile,
      addresses: draft.id ? profile.addresses.map(item => item.id === draft.id ? address : item) : [...profile.addresses, address],
      defaultAddress: profile.defaultAddress ?? address.id,
    }));
    setDraft(null);
    onStatus('Address saved.');
  }

  function removeAddress(id: string) {
    saveProfile(profile => {
      const addresses = profile.addresses.filter(item => item.id !== id);
      return { ...profile, addresses, defaultAddress: profile.defaultAddress === id ? addresses[0]?.id : profile.defaultAddress };
    });
    if (draft?.id === id) setDraft(null);
    setRemoveId(null);
    onStatus('Address removed.');
  }

  return <>
    <div className="flex flex-wrap items-center justify-between gap-4">
      <h2 id="account-view-heading" tabIndex={-1} className={accountHeading}>Saved addresses</h2>
      {canEdit && !draft && <button className={primary} type="button" onClick={() => openEditor({ ...emptyAddress(), name: customer.name })}>Add address</button>}
    </div>
    {draft && canEdit && <form onSubmit={saveAddress} className={surface + ' mt-6 grid max-w-2xl gap-4 p-5 sm:p-6'}>
      <h3 className="text-lg font-semibold">{draft.id ? 'Edit address' : 'New address'}</h3>
      <label className="grid gap-1 text-sm">Address label<input ref={labelRef} className={field} value={draft.label} required maxLength={40}
        onChange={event => setDraft({ ...draft, label: event.target.value })} /></label>
      <AddressFields address={draft} onChange={setDraft} />
      {error && <p role="alert" className="text-sm text-red-200">{error}</p>}
      <div className="flex flex-wrap gap-2"><button className={primary} type="submit">Save address</button>
        <button className={secondary} type="button" onClick={() => setDraft(null)}>Cancel</button></div>
    </form>}
    <div className="mt-6">
      {customer.addresses.length === 0 && !draft && <EmptyState>Save a delivery address to use it at checkout.</EmptyState>}
      {customer.addresses.length > 0 && <ul className="grid gap-4 sm:grid-cols-2">
        {customer.addresses.map(address => <li key={address.id} className={surface + ' flex flex-col gap-4 p-5'}>
          <div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold">{address.label}</h3>
            {customer.defaultAddress === address.id && <span className="border border-white/20 px-2 py-0.5 text-xs text-white/75">Default</span>}
          </div>
          <address className={muted + ' break-words not-italic'}>{address.name}<br />{address.street}<br />{address.city}, {address.region} {address.postal}</address>
          {canEdit && <div className="mt-auto flex flex-wrap gap-x-4 border-t border-white/15 pt-2">
            <button className={actionLink} aria-label={'Edit ' + address.label} type="button" onClick={() => openEditor(address)}>Edit</button>
            {address.id !== customer.defaultAddress && <button className={actionLink} type="button" onClick={() => {
              saveProfile(profile => ({ ...profile, defaultAddress: address.id }));
              onStatus('Default address updated.');
            }}>Set default</button>}
            <button className={actionLink} type="button" aria-label={'Remove ' + address.label} onClick={() => setRemoveId(address.id)}>Remove</button>
          </div>}
          {canEdit && removeId === address.id && <div className="border-t border-white/15 pt-4">
            <p className={muted}>Remove this saved address?</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button className={primary} type="button" onClick={() => removeAddress(address.id)}>Confirm removal</button>
              <button className={secondary} type="button" onClick={() => setRemoveId(null)}>Keep address</button>
            </div>
          </div>}
        </li>)}
      </ul>}
    </div>
  </>;
}

export default function CustomerWorkspace() {
  const store = useCommerce();
  const openPanel = useStorePanels();
  const activeCustomer = store.customer;
  const customer = activeCustomer ?? initialStore.profiles[sampleEmail];
  const orders = store.orders.filter(order => order.customer === customer.email);
  const activeDeliveries = orders.filter(order => order.delivery !== 'Delivered' && order.delivery !== 'Cancelled');
  const shipment = activeDeliveries.find(order => order.tracking) ?? activeDeliveries[0];
  const hash = useSyncExternalStore(subscribeToLocation, readHash, readServerHash);
  const requestedSection = sections.find(section => section.id === hash);
  const orderId = hash.startsWith('PR-') ? hash : undefined;
  const section = orderId ? 'orders' : requestedSection?.id ?? 'overview';
  const selectedOrder = orders.find(order => order.id === orderId);
  const name = customer.name.trim().split(/\s+/)[0];
  const [feedback, setFeedback] = useState({ hash: '', message: '' });

  const viewedHash = useRef('');
  useEffect(() => {
    if (viewedHash.current === hash) return;
    viewedHash.current = hash;
    document.getElementById('account-view-heading')?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [hash]);

  function setStatus(message: string) {
    setFeedback({ hash, message });
  }

  function saveProfile(change: (profile: Customer) => Customer) {
    update(state => {
      if (state.customer?.email !== activeCustomer?.email || !state.customer) return state;
      const profile = change(state.customer);
      return { ...state, customer: profile, profiles: { ...state.profiles, [profile.email]: profile } };
    });
  }

  function requestReturn(order: Order) {
    let requested = false;
    update(state => {
      const current = state.orders.find(item => item.id === order.id && item.customer === state.customer?.email);
      if (!current || current.returnStatus || current.delivery !== 'Delivered' || current.payment !== 'Paid') return state;
      requested = true;
      return appendLog({ ...state, orders: state.orders.map(item => item.id === order.id
        ? { ...item, returnStatus: 'Requested', timeline: [...item.timeline, { label: 'Return requested', date: now() }] }
        : item) }, 'Requested return', order.id, 'Preview customer');
    });
    setStatus(requested ? 'Return requested for ' + order.id + '.' : 'This order is no longer eligible for a return.');
  }

  return <div className="min-h-screen bg-[#0b0b0b] text-[#ffffff]">
    <Navbar />
    <main className="mx-auto max-w-6xl px-5 pb-20 pt-24 sm:px-8 md:pt-32 lg:px-12">
      <header className="flex flex-wrap items-center justify-between gap-4 border-y border-[#ffffff]/20 bg-[#191919] px-4 py-6 sm:px-7 sm:py-8">
        <h1 className="font-bebas text-[2.75rem] uppercase leading-none sm:text-7xl">Your account</h1>
        <button type="button" className={secondary + ' gap-2 max-sm:px-3 max-sm:tracking-normal'} onClick={() => openPanel('cart')}><ShoppingBag size={17} aria-hidden="true" /> View cart</button>
      </header>
      {!activeCustomer && <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border border-[#ffffff]/15 bg-[#171717] px-4 py-3">
        <p className={muted}>Sample account preview</p>
        <button className={secondary + ' max-sm:px-3 max-sm:tracking-normal'} type="button" onClick={() => { signIn(sampleEmail, customer.name, 'Sample profile'); setStatus('Sample profile opened.'); }}>Use sample profile</button>
      </div>}
      <div className="grid gap-7 pt-6 md:grid-cols-[11rem_minmax(0,1fr)] md:gap-10 md:pt-9 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-14">
        <aside>
          <nav aria-label="Account navigation" className="grid grid-cols-5 border border-[#ffffff]/15 bg-[#171717] md:grid-cols-1 md:gap-1 md:p-2">
            {sections.map(({ id, label, Icon }) => <a key={id} href={'#' + id} aria-current={section === id ? 'page' : undefined}
              onClick={() => setStatus('')}
              className={'flex min-h-11 items-center justify-center gap-2 text-xs font-semibold md:justify-start md:text-sm md:font-medium focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#dddddd] md:gap-3 md:px-3 ' +
                (section === id ? 'bg-[#353535] text-[#ffffff]' : 'text-white/75 hover:bg-white/[0.07] hover:text-white')}>
              <Icon size={19} aria-hidden="true" className="hidden md:block" />{label}
            </a>)}
          </nav>
        </aside>
        <section className="min-w-0 [&_h2:focus]:outline-none" aria-labelledby="account-view-heading">
          {section === 'overview' && <AccountOverview name={name} newest={orders[0]} shipment={shipment} products={store.products} />}
          {section === 'orders' && (orderId ? <>
            <a className={actionLink + ' mb-3'} href="#orders"><ArrowLeft size={16} aria-hidden="true" /> All orders</a>
            <h2 id="account-view-heading" tabIndex={-1} className={accountHeading}>{selectedOrder ? 'Order ' + selectedOrder.id : 'Order unavailable'}</h2>
            {selectedOrder ? <div className={surface + ' mt-6 p-5 sm:p-7'}>
              <div className="flex flex-wrap items-center justify-between gap-3"><p className={muted}>Placed {dateLabel(selectedOrder.date)}</p><DeliveryStatus order={selectedOrder} /></div>
              <OrderDetail order={selectedOrder} />
              <div className="mt-3 flex flex-wrap gap-3 border-t border-white/15 pt-4">
                {activeCustomer && <button type="button" className={secondary} onClick={() => {
                  if (buyAgain(selectedOrder.id)) openPanel('cart');
                  else setStatus('None of the items in this order can be added right now.');
                }}>Buy again</button>}
                {activeCustomer && selectedOrder.delivery === 'Delivered' && selectedOrder.payment === 'Paid' && !selectedOrder.returnStatus &&
                  <button type="button" className={secondary} onClick={() => requestReturn(selectedOrder)}>Request return</button>}
                <a className={actionLink} href={'mailto:' + store.settings.supportEmail + '?subject=' + encodeURIComponent('Help with order ' + selectedOrder.id)}>Get help with this order</a>
              </div>
            </div> : <p className={'mt-4 ' + muted}>This order could not be found in your account.</p>}
          </> : <>
            <h2 id="account-view-heading" tabIndex={-1} className={accountHeading}>Orders</h2>
            <div className="mt-6">
              {orders.length === 0 ? <EmptyState action={<Link className={primary} href="/shop">Browse the shop</Link>}>Your order history will appear here after your first purchase.</EmptyState> :
                <ul className="grid gap-4">{orders.map(order => <li key={order.id} className={surface + ' grid gap-4 p-5 sm:p-6'}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div><h3 className="font-semibold">Order {order.id}</h3><p className={muted}>{dateLabel(order.date)}</p></div>
                    <DeliveryStatus order={order} />
                  </div>
                  <OrderItemsSummary order={order} products={store.products} />
                  <div className="flex flex-wrap items-center justify-between gap-x-3 border-t border-white/15 pt-2">
                    <p className={muted}>Payment · {order.payment}</p>
                    <a className={actionLink} href={'#' + order.id} aria-label={'View order ' + order.id}>View order <ArrowRight size={16} aria-hidden="true" /></a>
                  </div>
                </li>)}</ul>}
            </div>
          </>)}
          {section === 'delivery' && <AccountDelivery orders={activeDeliveries} />}
          {section === 'addresses' && <AccountAddresses key={customer.email + Boolean(activeCustomer)} customer={customer} canEdit={Boolean(activeCustomer)} saveProfile={saveProfile} onStatus={setStatus} />}
          {section === 'profile' && <AccountProfile key={customer.email + Boolean(activeCustomer)} customer={customer} canEdit={Boolean(activeCustomer)} saveProfile={saveProfile} onStatus={setStatus} onSignOut={() => {
            signOut();
            setStatus('Signed out of preview.');
          }} />}
          <p role="status" className={muted + ' mt-4'}>{feedback.hash === hash && feedback.message}</p>
        </section>
      </div>
    </main>
  </div>;
}
