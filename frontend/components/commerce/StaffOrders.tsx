'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { money, type DeliveryStatus, type Order } from '../../lib/commerce/model';
import { operateOrder, type OrderAction } from '../../lib/commerce/staff';
import OrderDetail from './OrderDetail';
import { dateRanges, FilterBar, FilterSearch, FilterSelect, optionsFor, withinDays } from './AdminFilters';
import { field, primary } from './styles';

const deliveryChoices = ['In transit', 'Out for delivery', 'Delayed', 'Delivered'] as const;

function OrderActions({ order, onResult }: { order: Order; onResult: (value: string) => void }) {
  const [action, select] = useState('');
  const finished = order.fulfillment === 'Cancelled';
  const choices = [
    ...(order.payment === 'Pending' && !finished ? [['capture', 'Confirm payment']] : []),
    ...(order.payment === 'Paid' && order.fulfillment === 'Unfulfilled' ? [['pack', 'Mark packed']] : []),
    ...(!finished && ['Packed', 'Shipped'].includes(order.fulfillment) && ['Paid', 'Partially refunded'].includes(order.payment) ? [['track', 'Save carrier and tracking']] : []),
    ...(order.fulfillment === 'Shipped' && order.delivery !== 'Delivered' ? [['delivery', 'Update delivery']] : []),
    ...(['Paid','Partially refunded'].includes(order.payment) ? [['refund', 'Issue test refund']] : []),
    ...(!finished && order.fulfillment !== 'Shipped' ? [['cancel', 'Cancel order']] : []),
    ...(order.returnStatus === 'Requested' || order.returnStatus === 'Approved' ? [['return', 'Review return']] : []),
    ['note', 'Add staff note'],
  ];

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const value = (key: string) => String(data.get(key) ?? '').trim();
    let change: OrderAction;
    switch (action) {
      case 'capture': case 'pack': case 'cancel': change = { type: action }; break;
      case 'track': change = { type: action, carrier: value('carrier'), number: value('number'), estimate: value('estimate') }; break;
      case 'delivery': change = { type: action, status: value('status') as DeliveryStatus }; break;
      case 'refund': change = { type: action, amount: Math.round(Number(value('amount')) * 100), reason: value('reason') }; break;
      case 'return': change = { type: action, status: value('return') as 'Approved' | 'Declined' | 'Closed' }; break;
      case 'note': change = { type: action, note: value('note') }; break;
      default: return;
    }
    const result = operateOrder(order.id, change);
    onResult(result);
    if (result === 'Order updated.') select('');
  }

  return <form className="grid max-w-xl gap-3 border-t border-white/20 py-4" onSubmit={submit}>
    <label className="grid gap-1 text-sm">Order action
      <select className={field} value={action} onChange={event => select(event.target.value)}>
        <option value="">Choose an action</option>
        {choices.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
    </label>
    {action === 'track' && <>
      <label className="grid gap-1 text-sm">Carrier<input className={field} required name="carrier" defaultValue={order.tracking?.carrier} /></label>
      <label className="grid gap-1 text-sm">Tracking number<input className={field} required name="number" defaultValue={order.tracking?.number} /></label>
      <label className="grid gap-1 text-sm">Estimated delivery<input className={field} type="date" name="estimate" defaultValue={order.tracking?.estimate} /></label>
    </>}
    {action === 'delivery' && <label className="grid gap-1 text-sm">Delivery status<select className={field} name="status">
      {deliveryChoices.map(choice => <option key={choice}>{choice}</option>)}
    </select></label>}
    {action === 'note' && <label className="grid gap-1 text-sm">Note<textarea className={field} name="note" required maxLength={500} /></label>}
    {action === 'refund' && <>
      <label className="grid gap-1 text-sm">Refund amount (USD)<input className={field} name="amount" type="number" step=".01" min=".01" max={(order.total - order.refunded) / 100} required /></label>
      <label className="grid gap-1 text-sm">Reason<input className={field} name="reason" maxLength={200} required /></label>
    </>}
    {action === 'return' && <label className="grid gap-1 text-sm">Return decision<select className={field} name="return">
      {order.returnStatus === 'Requested' ? <><option>Approved</option><option>Declined</option></> : <option>Closed</option>}
    </select></label>}
    {action === 'cancel' && <p className="text-sm text-white/75">The items return to stock. An unpaid payment is voided and any paid balance is refunded.</p>}
    {['cancel','refund'].includes(action) && <label className="flex gap-2 text-sm"><input type="checkbox" required key={action} /> I reviewed the order and confirm this test action.</label>}
    {action && <button className={primary + ' justify-self-start'} type="submit">{action === 'refund' ? 'Confirm refund' : action === 'cancel' ? 'Confirm cancellation' : 'Apply action'}</button>}
  </form>;
}

export default function StaffOrders({ orders, linkedOrderId, queue, initialDate, today }: { orders: Order[]; linkedOrderId?: string; queue: string; initialDate: string; today: string }) {
  const [search, setSearch] = useState('');
  const [fulfillment, setFulfillment] = useState(queue === 'ready' ? 'Packed' : queue === 'open' ? 'Open' : '');
  const [returns, setReturns] = useState(queue === 'returns' ? 'Requested' : '');
  const [delivery, setDelivery] = useState('');
  const [date, setDate] = useState(initialDate);
  const [payment, setPayment] = useState('');
  const [result, setResult] = useState<{ id: string; message: string }>();
  const filtered = orders.filter(order => order.id === linkedOrderId || (
    (order.id + ' ' + order.customer + ' ' + order.lines.map(item => item.name).join(' ')).toLowerCase().includes(search.trim().toLowerCase())
    && (fulfillment === 'Open' ? order.fulfillment === 'Unfulfilled' || order.fulfillment === 'Packed' : !fulfillment || order.fulfillment === fulfillment)
    && (!payment || order.payment === payment) && (!returns || order.returnStatus === returns)
    && (!delivery || order.delivery === delivery) && withinDays(order.date, date, today)));

  useEffect(() => {
    if (!linkedOrderId) return;
    const detail = document.getElementById('staff-' + linkedOrderId);
    if (detail instanceof HTMLDetailsElement) {
      detail.open = true;
      detail.scrollIntoView({ block: 'start' });
    }
  }, [linkedOrderId]);

  return <>
    <FilterBar count={filtered.length} reset={search || fulfillment || payment || returns || delivery || date ? () => { setSearch(''); setFulfillment(''); setPayment(''); setReturns(''); setDelivery(''); setDate(''); } : undefined}>
      <FilterSearch label="Search orders" value={search} onChange={setSearch} />
      <FilterSelect label="Fulfillment" value={fulfillment} onChange={setFulfillment} options={optionsFor('All fulfillment', ['Open', 'Unfulfilled', 'Packed', 'Shipped', 'Cancelled'])} />
      <FilterSelect label="Payment" value={payment} onChange={setPayment} options={optionsFor('All payments', ['Pending', 'Paid', 'Partially refunded', 'Refunded', 'Voided'])} />
      <FilterSelect label="Delivery status" value={delivery} onChange={setDelivery} options={optionsFor('All delivery statuses', ['Awaiting shipment', 'In transit', 'Out for delivery', 'Delivered', 'Delayed', 'Cancelled'])} />
      <FilterSelect label="Returns" value={returns} onChange={setReturns} options={optionsFor('All returns', ['Requested', 'Approved', 'Declined', 'Closed'])} />
      <FilterSelect label="Order date" value={date} onChange={setDate} options={dateRanges} />
    </FilterBar>
    {filtered.length === 0 && <p>No orders match these filters.</p>}
    <div className="divide-y divide-white/20 border-y border-white/20">
      {filtered.map(order => <details key={order.id} id={'staff-' + order.id} className="scroll-mt-28">
        <summary className="cursor-pointer py-4">
          {order.id} · {money(order.total)} · {order.payment} · {order.fulfillment} · {order.delivery}
          {order.returnStatus && ' · Return ' + order.returnStatus.toLowerCase()}
        </summary>
        <p className="text-sm text-white/70">{order.customer}</p>
        <OrderDetail order={order} />
        {order.notes.length > 0 && <ul aria-label="Staff notes" className="my-4 grid gap-2 text-sm">{order.notes.map((note, index) => <li key={index}>{note}</li>)}</ul>}
        <p role="status" className="mb-3 text-sm text-white/80">{result?.id === order.id && result.message}</p>
        <OrderActions order={order} onResult={message => setResult({ id: order.id, message })} />
      </details>)}
    </div>
  </>;
}
