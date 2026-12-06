import { hydrationProducts } from '../../data/hydrationProducts';
import { energyProducts } from '../../data/energyProducts';
import { shakeProducts } from '../../data/shakeProducts';

export type Visibility = 'Active' | 'Draft' | 'Archived';
export type DeliveryStatus = 'Awaiting shipment' | 'In transit' | 'Out for delivery' | 'Delivered' | 'Delayed' | 'Cancelled';
export type PaymentStatus = 'Pending' | 'Paid' | 'Partially refunded' | 'Refunded' | 'Voided';
export type PaymentScenario = 'approved' | 'declined' | 'pending' | 'expired' | 'unknown';

export interface Category { id: string; name: string; visibility: 'Visible' | 'Hidden' | 'Archived'; archivedAt?: string }

export const defaultCategories: Category[] = ['Hydration', 'Energy', 'Shake'].map(name => ({ id: name, name, visibility: 'Visible' }));

export interface Product {
  sku: string;
  name: string;
  pack: string;
  price: number;
  stock: number;
  image: string;
  category: string;
  slug: string;
  description: string;
  visibility: Visibility;
  archivedAt?: string;
}

export interface CartLine { sku: string; quantity: number; price: number }

export interface Address {
  id: string;
  label: string;
  name: string;
  street: string;
  city: string;
  region: string;
  postal: string;
}

export interface Customer {
  name: string;
  email: string;
  addresses: Address[];
  defaultAddress?: string;
  phone?: string;
  orderUpdates?: boolean;
  marketing?: boolean;
  signInMethod?: 'Email' | 'Google' | 'Sample profile';
}

export interface Order {
  id: string;
  customer: string;
  date: string;
  address: Address;
  lines: { sku: string; name: string; pack: string; quantity: number; price: number }[];
  subtotal: number;
  shipping: number;
  tax: number;
  total: number;
  payment: PaymentStatus;
  fulfillment: 'Unfulfilled' | 'Packed' | 'Shipped' | 'Cancelled';
  delivery: DeliveryStatus;
  tracking?: { carrier: string; number: string; estimate: string };
  timeline: { label: string; date: string }[];
  notes: string[];
  refunded: number;
  returnStatus?: 'Requested' | 'Approved' | 'Declined' | 'Closed';
}

export interface Transaction {
  id: string;
  order?: string;
  customer?: string;
  kind: 'Payment' | 'Refund' | 'Void';
  amount: number;
  status: 'Succeeded' | 'Failed' | 'Pending' | 'Expired' | 'Unknown';
  date: string;
  settledAt?: string;
  reason?: string;
}

export interface Log { id: string; date: string; actor: string; action: string; record: string }
export interface Settings { lowStock: number; shipping: number; supportEmail: string; staff: { email: string; role: string }[] }
export interface Store {
  products: Product[];
  categories: Category[];
  cart: CartLine[];
  savedCarts: Record<string, CartLine[]>;
  customer: Customer | null;
  profiles: Record<string, Customer>;
  orders: Order[];
  transactions: Transaction[];
  activity: Log[];
  settings: Settings;
  cartNotice: string;
  nextOrder: number;
}

export const currency = 'USD';
export const money = (amount: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount / 100);
const storefrontProducts = [...hydrationProducts, ...energyProducts, ...shakeProducts];

export function productPath(product: Product) {
  const original = storefrontProducts.find(item => productSku(item.category, item.slug) === product.sku);
  return original && original.name === product.name && original.image === product.image && original.price === product.price / 100
    ? '/shop/' + original.category.toLowerCase() + '/' + original.slug
    : '/shop/item?sku=' + encodeURIComponent(product.sku);
}
export const productSku = (category: string, slug: string) => category.slice(0, 3).toUpperCase() + '-' + slug.toUpperCase() + '-01';
export const maxQuantity = 24;
export const sampleName = 'Harry';
export const sampleEmail = 'customer@example.test';
export const now = () => new Date().toISOString();

const sampleAddress: Address = { id: 'home', label: 'Home', name: sampleName, street: '100 Example Avenue', city: 'Portland', region: 'OR', postal: '97201' };
const sampleCustomer: Customer = { name: sampleName, email: sampleEmail, addresses: [sampleAddress], defaultAddress: 'home' };
const catalog: Product[] = storefrontProducts.map(product => ({
  ...product,
  sku: productSku(product.category, product.slug),
  description: 'description' in product ? product.description : product.tagline,
  pack: 'Single',
  price: Math.round(product.price * 100),
  stock: product.slug === 'lemon-lime' ? 3 : 42,
  visibility: 'Active',
}));

const exampleProduct = catalog[0];
const firstOrder: Order = {
  id: 'PR-1042', customer: sampleEmail, date: '2026-12-01T09:00:00Z', address: sampleAddress,
  lines: [{ sku: exampleProduct.sku, name: exampleProduct.name, pack: exampleProduct.pack, quantity: 3, price: exampleProduct.price }],
  subtotal: 897, shipping: 499, tax: 0, total: 1396, payment: 'Paid', fulfillment: 'Shipped', delivery: 'In transit',
  tracking: { carrier: 'Sample Carrier', number: 'DEMO-1042', estimate: '2026-12-10' },
  timeline: [{ label: 'Order confirmed', date: '2026-12-01T09:00:00Z' }, { label: 'Packed', date: '2026-12-01T14:00:00Z' }, { label: 'Shipped', date: '2026-12-02T11:00:00Z' }],
  notes: [], refunded: 0,
};
const queuedOrder: Order = {
  ...firstOrder, id: 'PR-1043', date: '2026-12-03T09:00:00Z',
  fulfillment: 'Unfulfilled', delivery: 'Awaiting shipment', tracking: undefined,
  timeline: [{ label: 'Order confirmed', date: '2026-12-03T09:00:00Z' }],
};

export const initialStore: Store = {
  categories: defaultCategories,
  products: [...catalog, { ...exampleProduct, sku: 'HYD-SAMPLE-12', name: 'Blue Raspberry', pack: '12 pack', stock: 0, price: 2999, visibility: 'Archived', archivedAt: '2026-12-01T09:00:00Z' }],
  cart: [], savedCarts: {}, customer: null, profiles: { [sampleEmail]: sampleCustomer },
  orders: [queuedOrder, firstOrder], cartNotice: '', nextOrder: 1044,
  transactions: [queuedOrder, firstOrder].map(order => ({ id: 'TX-' + order.id.slice(3), order: order.id, kind: 'Payment', amount: order.total, status: 'Succeeded', date: order.date })),
  activity: [{ id: '1', date: '2026-12-02T11:00:00Z', actor: 'Shipping staff', action: 'Shipped order', record: firstOrder.id }],
  settings: { lowStock: 5, shipping: 499, supportEmail: 'support@example.test', staff: [{ email: 'owner@example.test', role: 'Owner' }] },
};

export function isSellable(product: Product, categories: Category[]) {
  return product.visibility === 'Active' && categories.some(category => category.id === product.category && category.visibility === 'Visible');
}

export function cartRows(store: Store) {
  return store.cart.map(line => {
    const product = store.products.find(item => item.sku === line.sku);
    const limit = product && isSellable(product, store.categories) ? Math.min(product.stock, maxQuantity) : 0;
    return { ...line, product, limit, changed: !!product && product.price !== line.price };
  });
}

export function quote(store: Store, speed: 'standard' | 'express') {
  const rows = cartRows(store);
  const subtotal = rows.reduce((sum, row) => sum + (row.product?.price ?? row.price) * row.quantity, 0);
  const shipping = speed === 'express' ? store.settings.shipping + 500 : store.settings.shipping;
  return { subtotal, shipping, tax: 0, total: subtotal + shipping, valid: rows.length > 0 && rows.every(row => row.limit >= row.quantity && !row.changed) };
}

export function appendLog(store: Store, action: string, record: string, actor = 'Preview staff'): Store {
  return { ...store, activity: [{ id: crypto.randomUUID(), date: now(), actor, action, record }, ...store.activity] };
}
