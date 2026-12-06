import type { ReactNode } from 'react';
import { field, secondary } from './styles';

export function FilterSelect({ label, value, onChange, options }: {
  label: string;
  value: string;
  onChange: (next: string) => void;
  options: readonly (readonly [string, string])[];
}) {
  return <label className="grid min-w-0 gap-1 text-sm">{label}
    <select className={field} value={value} onChange={event => onChange(event.target.value)}>
      {options.map(([key, text]) => <option value={key} key={key}>{text}</option>)}
    </select>
  </label>;
}

export function FilterSearch({ label, value, onChange }: { label: string; value: string; onChange: (next: string) => void }) {
  return <label className="grid min-w-0 gap-1 text-sm">{label}
    <input type="search" className={field} value={value} onChange={event => onChange(event.target.value)} />
  </label>;
}

export function FilterBar({ children, reset, count }: { children: ReactNode; reset?: () => void; count: number }) {
  return <div className="mb-4 grid gap-3 border border-white/10 bg-white/[0.025] p-3 sm:p-4">
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,10rem),1fr))] items-end gap-3">{children}</div>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p role="status" className="text-sm text-white/70">{count} {count === 1 ? 'result' : 'results'}</p>
      {reset && <button type="button" onClick={reset} className={secondary}>Clear filters</button>}
    </div>
  </div>;
}

export function optionsFor(all: string, choices: string[]) {
  return [['', all], ...[...new Set(choices)].map(value => [value, value])] as [string, string][];
}

export const dateRanges = [['', 'All time'], ['7', 'Last 7 days'], ['30', 'Last 30 days']] as const;

export function withinDays(date: string | undefined, days: string, today: string) {
  if (!days) return true;
  if (!date || !today) return false;
  const firstDay = new Date(Date.parse(today) - (Number(days) - 1) * 86_400_000).toISOString().slice(0, 10);
  const day = date.slice(0, 10);
  return day >= firstDay && day <= today;
}
