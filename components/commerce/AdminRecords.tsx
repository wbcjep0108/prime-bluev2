'use client';

import { useState } from 'react';
import { money, type Log, type Transaction } from '../../lib/commerce/model';
import { dateRanges, FilterBar, FilterSearch, FilterSelect, optionsFor, withinDays } from './AdminFilters';
import { PreviewSection } from './CommercePreview';
import { textLink } from './styles';

const paymentReview = ['Pending', 'Failed', 'Unknown', 'Expired'];

export function needsPaymentReview(item: Transaction) {
  return item.kind === 'Payment' && paymentReview.includes(item.status);
}

export function AdminTransactions({ records, today, queue, initialDate }: {
  records: Transaction[]; today: string; queue: string; initialDate: string;
}) {
  const [search, setSearch] = useState('');
  const [kind, setKind] = useState('');
  const [status, setStatus] = useState(queue === 'payment-review' ? 'review' : '');
  const [date, setDate] = useState(initialDate);
  const rows = records.filter(item => (!kind || item.kind === kind)
    && (status === 'review' ? needsPaymentReview(item) : !status || item.status === status)
    && withinDays(item.date, date, today)
    && [item.id, item.order, item.customer, item.reason].join(' ').toLowerCase().includes(search.trim().toLowerCase()));
  return <PreviewSection id="transactions" title="Transaction history">
    <FilterBar count={rows.length} reset={search || kind || status || date ? () => { setSearch(''); setKind(''); setStatus(''); setDate(''); } : undefined}>
      <FilterSearch label="Search transactions" value={search} onChange={setSearch} />
      <FilterSelect label="Type" value={kind} onChange={setKind} options={optionsFor('All types', ['Payment', 'Refund', 'Void'])} />
      <FilterSelect label="Transaction status" value={status} onChange={setStatus} options={[...optionsFor('All statuses', ['Succeeded', 'Failed', 'Pending', 'Expired', 'Unknown']), ['review', 'Needs review']]} />
      <FilterSelect label="Transaction date" value={date} onChange={setDate} options={dateRanges} />
    </FilterBar>
    {rows.length ? <ul className="divide-y divide-white/15">
      {rows.map(item => <li className="grid gap-1 py-3 text-sm sm:grid-cols-[1.5fr_1fr_auto]" key={item.id}>
        <div><p className="font-semibold">{item.id} · {item.kind}</p>{item.order && <a className={textLink} href={'#staff-' + item.order}>{item.order}</a>}</div>
        <p className="text-white/75">{item.status} · {item.date.slice(0, 10)}{item.reason && <span className="block">{item.reason}</span>}</p>
        <p>{money(item.amount)}</p>
      </li>)}
    </ul> : <p className="text-white/65">No transactions match these filters.</p>}
  </PreviewSection>;
}

export function AdminActivity({ records, today }: { records: Log[]; today: string }) {
  const [search, setSearch] = useState('');
  const [actor, setActor] = useState('');
  const [action, setAction] = useState('');
  const [date, setDate] = useState('');
  const rows = records.filter(item => (!actor || item.actor === actor) && (!action || item.action === action)
    && withinDays(item.date, date, today)
    && [item.action, item.actor, item.record].join(' ').toLowerCase().includes(search.trim().toLowerCase()));
  return <PreviewSection id="logs" title="Activity log">
    <FilterBar count={rows.length} reset={search || actor || action || date ? () => { setSearch(''); setActor(''); setAction(''); setDate(''); } : undefined}>
      <FilterSearch label="Search activity" value={search} onChange={setSearch} />
      <FilterSelect label="Actor" value={actor} onChange={setActor} options={optionsFor('All actors', records.map(item => item.actor))} />
      <FilterSelect label="Action" value={action} onChange={setAction} options={optionsFor('All actions', records.map(item => item.action))} />
      <FilterSelect label="Activity date" value={date} onChange={setDate} options={dateRanges} />
    </FilterBar>
    {rows.length ? <ul className="divide-y divide-white/15">
      {rows.map(item => <li className="flex flex-wrap justify-between gap-2 py-3 text-sm" key={item.id}>
        <span><strong>{item.action}</strong> · {item.record}</span>
        <span className="text-white/65">{item.actor} · <time dateTime={item.date}>{item.date.slice(0, 16).replace('T', ' ')} UTC</time></span>
      </li>)}
    </ul> : <p className="text-white/65">No activity matches these filters.</p>}
  </PreviewSection>;
}
