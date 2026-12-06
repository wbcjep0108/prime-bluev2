'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { hasErrors, validateLogin, validateRegister } from '../../lib/auth/validation';
import { sampleEmail, sampleName, type Customer } from '../../lib/commerce/model';
import { signIn, snapshot } from '../../lib/commerce/preview';
import TextField from '../auth/TextField';
import PasswordField from '../auth/PasswordField';
import FormAlert from '../auth/FormAlert';
import { primary, secondary } from './styles';

export default function CheckoutAuthDialog({ onClose, onSignedIn }: { onClose: () => void; onSignedIn: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [register, setRegister] = useState(false);
  const [form, setForm] = useState({ fullName: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState<Partial<typeof form>>({});
  const [message, setMessage] = useState('');

  useEffect(() => {
    const dialog = ref.current;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const overflow = document.body.style.overflow;
    dialog?.showModal();
    document.body.style.overflow = 'hidden';
    return () => { dialog?.close(); document.body.style.overflow = overflow; previous?.focus(); };
  }, []);

  function change(key: keyof typeof form, value: string) {
    setForm(previous => ({ ...previous, [key]: value }));
    setErrors(previous => ({ ...previous, [key]: undefined }));
    setMessage('');
  }

  function finish(email: string, name: string, method?: Customer['signInMethod']) {
    signIn(email, name, method);
    onSignedIn();
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = register ? validateRegister(form) : validateLogin(form);
    setErrors(nextErrors);
    setMessage('');
    if (hasErrors(nextErrors)) {
      const key = Object.keys(nextErrors)[0];
      document.getElementById('checkout-auth-' + key)?.focus();
      return;
    }
    const email = form.email.trim().toLowerCase();
    const exists = snapshot().profiles[email];
    if (register && exists) return setMessage('That preview account already exists. Choose Log in.');
    if (!register && !exists) return setMessage('No preview account matches that email. Create one or use the sample account.');
    finish(email, register ? form.fullName.trim() : exists.name);
  }

  return (
    <dialog data-lenis-prevent ref={ref} aria-labelledby="checkout-auth-title" aria-describedby="checkout-auth-description"
      onCancel={event => { event.preventDefault(); onClose(); }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg cursor-auto overflow-y-auto rounded-sm border border-white/25 bg-[#101010] p-5 text-white backdrop:bg-black/75 sm:p-8">
      <header className="flex items-start justify-between gap-4 border-b border-white/20 pb-4">
        <h2 id="checkout-auth-title" className="font-bebas text-4xl uppercase">Continue to checkout</h2>
        <button type="button" className={secondary} onClick={onClose}>Close</button>
      </header>
      <p id="checkout-auth-description" className="mt-4 text-sm text-white/70">Your cart will stay here. This preview uses sample accounts and test passwords.</p>
      <div className="my-4 grid grid-cols-2 gap-2" aria-label="Account options">
        <button type="button" aria-pressed={!register} className={!register ? primary : secondary} onClick={() => { setRegister(false); setErrors({}); setMessage(''); }}>Log in</button>
        <button type="button" aria-pressed={register} className={register ? primary : secondary} onClick={() => { setRegister(true); setErrors({}); setMessage(''); }}>Create account</button>
      </div>
      <form noValidate onSubmit={submit} className="grid gap-4">
        <FormAlert variant="error" message={message} />
        {register && <TextField id="checkout-auth-fullName" label="Full name" value={form.fullName} onChange={event => change('fullName', event.target.value)} error={errors.fullName} autoComplete="name" />}
        <TextField id="checkout-auth-email" label="Email" type="email" value={form.email} onChange={event => change('email', event.target.value)} error={errors.email} autoComplete="email" />
        <PasswordField id="checkout-auth-password" label="Password" value={form.password} onChange={event => change('password', event.target.value)} error={errors.password} autoComplete="off" />
        {register && <PasswordField id="checkout-auth-confirmPassword" label="Confirm password" value={form.confirmPassword} onChange={event => change('confirmPassword', event.target.value)} error={errors.confirmPassword} autoComplete="off" />}
        <button type="submit" className={primary}>{register ? 'Create preview account' : 'Log in to preview'}</button>
      </form>
      <div className="mt-4 grid gap-2 border-t border-white/20 pt-4">
        <button type="button" className={secondary} onClick={() => finish(sampleEmail, sampleName, 'Google')}>Continue with Google · Demo</button>
        <button type="button" className={secondary} onClick={() => finish(sampleEmail, sampleName, 'Sample profile')}>Use sample account</button>
      </div>
    </dialog>
  );
}
