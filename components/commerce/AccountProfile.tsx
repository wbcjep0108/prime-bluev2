'use client';

import { useState, type FormEvent } from 'react';
import type { Customer } from '../../lib/commerce/model';
import { field, primary, secondary } from './styles';

const panel = 'border border-white/15 bg-[#171717] p-5 sm:p-7';

export default function AccountProfile({ customer, canEdit, saveProfile, onStatus, onSignOut }: {
  customer: Customer;
  canEdit: boolean;
  saveProfile: (change: (person: Customer) => Customer) => void;
  onStatus: (message: string) => void;
  onSignOut: () => void;
}) {
  const [error, setError] = useState('');
  const [changeEmail, setChangeEmail] = useState(false);
  const [requestedEmail, setRequestedEmail] = useState('');

  function saveDetails(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get('name') ?? '').trim();
    const phone = String(data.get('phone') ?? '').trim();
    if (!name) { setError('Enter your full name.'); return; }
    saveProfile(person => ({ ...person, name, phone }));
    setError('');
    onStatus('Profile updated.');
  }

  function savePreferences(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    saveProfile(person => ({ ...person, orderUpdates: data.has('orderUpdates'), marketing: data.has('marketing') }));
    onStatus('Preferences saved.');
  }

  return <>
    <h2 id="account-view-heading" tabIndex={-1} className="font-bebas text-4xl uppercase leading-none sm:text-5xl">Profile settings</h2>
    <div className="mt-6 grid gap-4">
      <section className={panel} aria-labelledby="personal-details">
        <h3 id="personal-details" className="font-bebas text-3xl uppercase">Personal details</h3>
        {canEdit ? <form onSubmit={saveDetails} className="mt-4 grid max-w-lg gap-4">
          <label className="grid gap-1 text-sm">Full name<input name="name" autoComplete="name" className={field} required maxLength={60} defaultValue={customer.name} /></label>
          <label className="grid gap-1 text-sm">Phone <span className="sr-only">optional</span>
            <input name="phone" type="tel" autoComplete="tel" className={field} maxLength={30} defaultValue={customer.phone} aria-describedby="phone-use" />
            <span id="phone-use" className="text-white/65">Optional delivery contact.</span>
          </label>
          {error && <p role="alert" className="text-sm text-red-200">{error}</p>}
          <button className={primary + ' w-fit'} type="submit">Save changes</button>
        </form> : <dl className="mt-4 text-sm"><dt className="text-white/65">Full name</dt><dd className="mt-1">{customer.name}</dd></dl>}
      </section>
      <section className={panel} aria-labelledby="account-preferences">
        <h3 id="account-preferences" className="font-bebas text-3xl uppercase">Preferences</h3>
        <form onSubmit={savePreferences} className="mt-4 grid gap-4">
          <label className="flex items-start gap-3 text-sm"><input className="mt-1 size-4 accent-white" name="orderUpdates" type="checkbox" defaultChecked={customer.orderUpdates ?? true} disabled={!canEdit} /> Email updates about my orders</label>
          <label className="flex items-start gap-3 text-sm"><input className="mt-1 size-4 accent-white" name="marketing" type="checkbox" defaultChecked={customer.marketing ?? false} disabled={!canEdit} /> PRIME news and offers</label>
          {canEdit && <button type="submit" className={secondary + ' w-fit'}>Save preferences</button>}
        </form>
      </section>
      <section className={panel} aria-labelledby="account-signin">
        <h3 id="account-signin" className="font-bebas text-3xl uppercase">Sign-in</h3>
        <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
          <div><dt className="text-white/65">Account email</dt><dd className="mt-1 break-words">{customer.email}</dd></div>
          {canEdit && <div><dt className="text-white/65">Sign-in method</dt><dd className="mt-1">{customer.signInMethod ?? 'Preview session'}</dd></div>}
        </dl>
        {canEdit && <>
          <div className="mt-5 flex flex-wrap gap-2">
            {customer.signInMethod !== 'Google' && !changeEmail && <button type="button" className={secondary} onClick={() => setChangeEmail(true)}>Change email</button>}
            <button type="button" className={secondary} onClick={onSignOut}>Sign out</button>
          </div>
          {changeEmail && <form className="mt-4 grid max-w-lg gap-3 border-t border-white/15 pt-4" onSubmit={event => {
            event.preventDefault();
            const email = String(new FormData(event.currentTarget).get('email') ?? '').trim().toLowerCase();
            if (email === customer.email) { onStatus('Enter a different email address.'); return; }
            setRequestedEmail(email);
            setChangeEmail(false);
          }}>
            <label className="grid gap-1 text-sm">New email<input name="email" type="email" autoComplete="email" className={field} required /></label>
            <div className="flex flex-wrap gap-2"><button type="submit" className={primary}>Preview verification</button>
              <button type="button" className={secondary} onClick={() => setChangeEmail(false)}>Cancel</button></div>
          </form>}
          {requestedEmail && <p role="status" className="mt-4 break-words text-sm text-white/75">Verification would be sent to {requestedEmail}. Your account email remains active in this preview.</p>}
        </>}
      </section>
    </div>
  </>;
}
