'use client';

import { useState } from 'react';
import { money, type Order, type Transaction } from '../../lib/commerce/model';
import { withinDays } from './AdminFilters';
import { field } from './styles';

const dayFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

export default function AdminChart({ orders, transactions, days, today }: { orders: Order[]; transactions: Transaction[]; days: string; today: string }) {
  const [metric, setMetric] = useState('orders');
  const settled = transactions.filter(item => item.status === 'Succeeded' && item.kind !== 'Void' && withinDays(item.settledAt ?? item.date, days, today));
  const orderValues = orders.map(item => ({ date: item.date, value: 1 }));
  const paymentValues = settled.map(item => ({ date: item.settledAt ?? item.date, value: item.kind === 'Refund' ? -item.amount : item.amount }));
  const values = metric === 'orders' ? orderValues : paymentValues;
  const dates = [...orders.map(item => item.date.slice(0, 10)), ...settled.map(item => (item.settledAt ?? item.date).slice(0, 10))].sort();
  const first = days ? Date.parse(today) - (Number(days) - 1) * 86_400_000 : Date.parse(dates[0]);
  const last = Date.parse(days ? today : dates.at(-1) ?? '');
  const span = Number.isFinite(first) && Number.isFinite(last) ? Math.max(1, Math.round((last - first) / 86_400_000) + 1) : 0;
  const step = Math.max(1, Math.ceil(span / 12));
  const series = Array.from({ length: Math.ceil(span / step) }, (_, index) => {
    const start = first + index * step * 86_400_000;
    const end = Math.min(last, start + (step - 1) * 86_400_000);
    const label = dayFormat.format(start) + (end > start ? ' – ' + dayFormat.format(end) : '');
    const value = values.reduce((sum, item) => {
      const day = Date.parse(item.date.slice(0, 10));
      return day >= start && day <= end ? sum + item.value : sum;
    }, 0);
    return { start, label, value };
  });
  const max = Math.max(1, ...series.map(item => Math.abs(item.value)));
  const format = metric === 'orders' ? String : money;

  return <section className="mt-6 border border-white/15 bg-[#111111] p-4 sm:p-6" aria-labelledby="dashboard-chart-title">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h3 id="dashboard-chart-title" className="font-bebas text-3xl uppercase">Store activity</h3>
        <p className="text-sm text-white/65">{metric === 'orders' ? 'Orders placed, including pending payments.' : 'Successful payments minus successful refunds.'}</p>
      </div>
      <label className="grid gap-1 text-sm">Chart metric
        <select className={field} value={metric} onChange={event => setMetric(event.target.value)}><option value="orders">Orders placed</option><option value="payments">Net payments</option></select>
      </label>
    </div>
    {values.length ? <>
      <figure className="mt-5">
        <figcaption className="mb-3 text-sm text-white/75">{metric === 'orders' ? 'Orders placed' : 'Net payments'} · {format(values.reduce((sum, item) => sum + item.value, 0))} total</figcaption>
        <div className="overflow-x-auto">
          <div className="grid min-w-[22rem] gap-2" style={{ gridTemplateColumns: 'repeat(' + series.length + ', minmax(0, 1fr))' }} aria-hidden="true">
            {series.map(item => <div key={item.start} className="min-w-0 text-center" title={item.label + ': ' + format(item.value)}>
              <div className="grid h-40 grid-rows-[2fr_1fr] bg-[repeating-linear-gradient(to_bottom,transparent_0%,transparent_calc(33.33%-1px),rgb(255_255_255/.08)_calc(33.33%-1px),rgb(255_255_255/.08)_33.33%)]">
                <div className="flex items-end justify-center border-b border-white/25"><span className="block w-2/3 max-w-10 bg-neutral-200" style={{ height: Math.max(0, item.value) / max * 100 + '%' }} /></div>
                <div className="flex justify-center"><span className="block w-2/3 max-w-10 bg-neutral-500" style={{ height: Math.max(0, -item.value) / max * 100 + '%' }} /></div>
              </div>
              <p className="mt-2 text-xs text-white/70">{dayFormat.format(item.start)}</p>
            </div>)}
          </div>
        </div>
      </figure>
      <details className="mt-4 text-sm">
        <summary className="cursor-pointer py-2 underline underline-offset-4">View chart data</summary>
        <table className="w-full text-left">
          <thead><tr><th scope="col" className="py-2">Period (UTC)</th><th scope="col" className="text-right">Value</th></tr></thead>
          <tbody>{series.map(item => <tr key={item.start} className="border-t border-white/10"><th scope="row" className="py-2 font-normal">{item.label}</th><td className="text-right">{format(item.value)}</td></tr>)}</tbody>
        </table>
      </details>
    </> : <p className="mt-5 border-t border-white/15 pt-5 text-sm text-white/65">No activity for this metric in the selected period.</p>}
  </section>;
}
