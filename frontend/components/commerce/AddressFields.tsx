import type { Address } from '../../lib/commerce/model';
import { field } from './styles';

export function emptyAddress(): Address {
  return { id: '', label: 'Home', name: '', street: '', city: '', region: '', postal: '' };
}

const fields = [
  ['name', 'Recipient', 'name'], ['street', 'Street address', 'street-address'],
  ['city', 'City', 'address-level2'], ['region', 'State or region', 'address-level1'], ['postal', 'ZIP code', 'postal-code'],
] as const;

export default function AddressFields({ address, onChange }: { address: Address; onChange: (next: Address) => void }) {
  return <div className="grid gap-3 sm:grid-cols-2">
    {fields.map(([key, label, autoComplete]) => (
      <label className={'grid gap-1 text-sm ' + (key === 'street' || key === 'name' ? 'sm:col-span-2' : '')} key={key}>{label}
        <input required className={field} autoComplete={'shipping ' + autoComplete} maxLength={100}
          value={address[key]} onChange={event => onChange({ ...address, [key]: event.target.value })} />
      </label>
    ))}
  </div>;
}
