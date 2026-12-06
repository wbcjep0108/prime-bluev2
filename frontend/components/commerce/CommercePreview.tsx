import type { ReactNode } from 'react';
import Navbar from '../Navbar';

interface CommercePreviewProps {
  title: string;
  links: readonly (readonly [id: string, label: string])[];
  children: ReactNode;
}

export function CommercePreview({ title, links, children }: CommercePreviewProps) {
  return (
    <div className="min-h-screen bg-[#080808] text-white">
      <Navbar />
      <main className="mx-auto max-w-6xl px-6 pb-16 pt-28 md:px-12">
        <header className="border-y border-white/20 py-6">
          <h1 className="font-bebas text-6xl uppercase leading-none md:text-7xl">{title}</h1>
          <p className="mt-2 text-sm text-white/65">Design preview · Sample data</p>
        </header>
        {links.length > 0 && <nav aria-label={title + ' sections'} className="mt-4 flex flex-wrap gap-x-6 gap-y-2 border-b border-white/20 pb-3">
          {links.map(([id, label]) => (
            <a className="inline-flex min-h-11 items-center text-sm font-semibold underline decoration-white/35 underline-offset-4 hover:decoration-white" key={id} href={'#' + id}>{label}</a>
          ))}
        </nav>}
        {children}
      </main>
    </div>
  );
}

type PreviewSectionProps = { id: string; title: string } & (
  | { children: ReactNode; columns?: never; rows?: never }
  | { children?: never; columns: string[]; rows: string[][] }
);

export function PreviewSection({ id, title, children, columns, rows }: PreviewSectionProps) {
  return (
    <section id={id} className="scroll-mt-28 border-b border-white/20 py-6" aria-labelledby={id + '-heading'}>
      <h2 id={id + '-heading'} className="mb-4 font-bebas text-3xl uppercase">{title}</h2>
      {children ?? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-max border-collapse text-left text-sm">
            <thead className="border-b border-white/30 text-xs uppercase tracking-wider text-white/65">
              <tr>{columns?.map(label => <th className="px-3 py-2" scope="col" key={label}>{label}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-white/15">
              {rows?.map(([key, ...cells]) => (
                <tr key={key}>
                  <th className="px-3 py-3 font-semibold" scope="row">{key}</th>
                  {cells.map((cell, index) => <td className="px-3 py-3 text-white/75" key={columns?.[index + 1]}>{cell}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
