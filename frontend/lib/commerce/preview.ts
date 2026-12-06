import { appendLog, cartRows, defaultCategories, initialStore, isSellable, maxQuantity, now, quote, sampleEmail, sampleName } from './model';
import type { Address, CartLine, Customer, Order, PaymentScenario, Store, Transaction } from './model';

const storageKey = 'prime-commerce-preview-v2';
let current = initialStore;
let raw: string | null | undefined;
const listeners = new Set<() => void>();

export function snapshot() {
  try {
    const next = localStorage.getItem(storageKey);
    if (next !== raw) {
      raw = next;
      current = next ? restoreStore(JSON.parse(next) as Store) : initialStore;
    }
  } catch { /* Keep the in-memory preview when storage is unavailable. */ }
  return current;
}

function restoreStore(store: Store): Store {
  if (store.categories) return store;
  const rename = (person: Customer) => ({ ...person, name: person.name === 'Alex Morgan' ? sampleName : person.name,
    addresses: person.addresses.map(address => address.id === 'home' && address.name === 'Alex Morgan' ? { ...address, name: sampleName } : address) });
  const person = store.profiles[sampleEmail];
  return { ...store, categories: defaultCategories,
    customer: store.customer?.email === sampleEmail ? rename(store.customer) : store.customer,
    profiles: person ? { ...store.profiles, [sampleEmail]: rename(person) } : store.profiles,
    orders: store.orders.map(order => order.customer === sampleEmail && ['PR-1042', 'PR-1043'].includes(order.id) && order.address.name === 'Alex Morgan'
      ? { ...order, address: { ...order.address, name: sampleName } } : order),
  };
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  const changed = (event: StorageEvent) => { if (!event.key || event.key === storageKey) listener(); };
  window.addEventListener('storage', changed);
  return () => { listeners.delete(listener); window.removeEventListener('storage', changed); };
}

// Frontend-only adapter. Replace these commands with API mutations and revalidation.
export function update(change: (state: Store) => Store) {
  current = change(snapshot());
  try {
    const next = JSON.stringify(current);
    localStorage.setItem(storageKey, next);
    raw = next;
  } catch { /* The current tab can still review the flow. */ }
  listeners.forEach(listener => listener());
  return current;
}

export function updateCart(sku: string, quantity: number, mode: 'set' | 'add' = 'set') {
  let note = '';
  update(store => {
    const item = store.products.find(product => product.sku === sku);
    const existing = store.cart.find(line => line.sku === sku);
    const value = mode === 'add' ? (existing?.quantity ?? 0) + quantity : quantity;
    if (value === 0) return { ...store, cart: store.cart.filter(line => line.sku !== sku) };
    if (!item || !isSellable(item, store.categories) || !Number.isInteger(value) || value < 1 || value > Math.min(maxQuantity, item.stock)) {
      note = 'That quantity is unavailable.';
      return store;
    }
    const line = { sku, quantity: value, price: existing?.price ?? item.price };
    note = mode === 'add' ? 'Added to cart.' : 'Quantity updated.';
    return { ...store, cart: existing ? store.cart.map(entry => entry.sku === sku ? line : entry) : [...store.cart, line] };
  });
  return note;
}

export function acceptCartPrices() {
  update(store => ({ ...store, cart: store.cart.map(line => ({
    ...line, price: store.products.find(product => product.sku === line.sku)?.price ?? line.price,
  })) }));
}

export function signIn(email: string, name: string, signInMethod: Customer['signInMethod'] = 'Email') {
  const normalized = email.trim().toLowerCase();
  update(store => {
    if (store.customer) return store;
    const profile = Object.hasOwn(store.profiles, normalized) ? store.profiles[normalized] : { email: normalized, name, addresses: [] };
    const customer = { ...profile, signInMethod };
    const existing = store.savedCarts[normalized] ?? [];
    const merged = new Map<string, CartLine>(existing.map(line => [line.sku, line]));
    for (const item of store.cart) {
      const before = merged.get(item.sku);
      merged.set(item.sku, { ...item, quantity: item.quantity + (before?.quantity ?? 0) });
    }
    let adjusted = false;
    const cart: CartLine[] = [];
    for (const item of merged.values()) {
      const product = store.products.find(entry => entry.sku === item.sku);
      const limit = product && isSellable(product, store.categories) ? Math.min(maxQuantity, product.stock) : 0;
      const quantity = Math.min(item.quantity, limit);
      if (quantity < item.quantity) adjusted = true;
      if (quantity > 0) cart.push({ ...item, quantity });
    }
    return {
      ...store, customer, profiles: { ...store.profiles, [normalized]: customer }, cart,
      cartNotice: adjusted ? 'Your cart was adjusted to match available stock. Review the items before paying.' : '',
    };
  });
}

export function buyAgain(orderId: string) {
  let added = 0;
  let skipped = 0;
  update(store => {
    const order = store.orders.find(item => item.id === orderId && item.customer === store.customer?.email);
    if (!order) return store;
    const cart = new Map(store.cart.map(line => [line.sku, line]));
    for (const line of order.lines) {
      const product = store.products.find(item => item.sku === line.sku);
      const existing = cart.get(line.sku);
      const quantity = existing?.quantity ?? 0;
      const available = product && isSellable(product, store.categories) ? Math.max(0, Math.min(maxQuantity, product.stock) - quantity) : 0;
      const toAdd = Math.min(available, line.quantity);
      if (product && toAdd) cart.set(line.sku, { sku: line.sku, quantity: quantity + toAdd, price: existing?.price ?? product.price });
      added += toAdd;
      skipped += line.quantity - toAdd;
    }
    if (!added) return store;
    return { ...store, cart: [...cart.values()], cartNotice: skipped ? skipped + ' items from your previous order could not be added.' : '' };
  });
  return added;
}

export function signOut() {
  update(store => store.customer ? {
    ...store, savedCarts: { ...store.savedCarts, [store.customer.email]: store.cart }, customer: null, cart: [], cartNotice: '',
  } : store);
}

export function submitPreviewOrder(address: Address, speed: 'standard' | 'express', scenario: PaymentScenario) {
  let result: { order?: Order; error?: string } = {};
  update(store => {
    const totals = quote(store, speed);
    if (!store.customer || !totals.valid) {
      result = { error: 'Review your session, stock and prices before submitting.' };
      return store;
    }
    if (store.transactions.some(item => item.customer === store.customer?.email && item.status === 'Unknown')) {
      result = { error: 'Review the previous payment attempt before submitting again.' };
      return store;
    }
    const status = { approved: 'Succeeded', declined: 'Failed', pending: 'Pending', expired: 'Expired', unknown: 'Unknown' } as const;
    const date = now();
    const transaction: Transaction = { id: 'TX-' + crypto.randomUUID().slice(0, 8).toUpperCase(), kind: 'Payment', customer: store.customer.email, amount: totals.total, status: status[scenario], date };
    if (scenario !== 'approved' && scenario !== 'pending') {
      result = { error: { declined: 'Payment declined. Choose another outcome and try again.', expired: 'The payment session expired. Review your order and try again.', unknown: 'The payment result is unknown. Check transaction history before retrying.' }[scenario] };
      return { ...store, transactions: [transaction, ...store.transactions] };
    }
    const id = 'PR-' + store.nextOrder;
    const paid = scenario === 'approved';
    const lines = cartRows(store).map(({ product, quantity }) => ({
      sku: product!.sku, name: product!.name, pack: product!.pack, quantity, price: product!.price,
    }));
    const order: Order = {
      id, customer: store.customer.email, date, address, lines,
      subtotal: totals.subtotal, shipping: totals.shipping, tax: totals.tax, total: totals.total,
      payment: paid ? 'Paid' : 'Pending', fulfillment: 'Unfulfilled', delivery: 'Awaiting shipment',
      timeline: [{ label: paid ? 'Order confirmed' : 'Payment pending', date }], notes: [], refunded: 0,
    };
    result = { order };
    return appendLog({
      ...store, cart: [], cartNotice: '', savedCarts: { ...store.savedCarts, [store.customer.email]: [] },
      nextOrder: store.nextOrder + 1, orders: [order, ...store.orders],
      products: store.products.map(product => ({ ...product, stock: product.stock - (lines.find(line => line.sku === product.sku)?.quantity ?? 0) })),
      transactions: [{ ...transaction, order: id }, ...store.transactions],
    }, paid ? 'Placed order' : 'Submitted pending order', id, 'Preview customer');
  });
  return result;
}
