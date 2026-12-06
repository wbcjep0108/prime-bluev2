import { appendLog, now } from './model';
import type { Category, DeliveryStatus, Order, Product, Store, Transaction } from './model';
import { update } from './preview';

export function saveProduct(product: Product, previousSku?: string) {
  if (!product.sku || !product.name || !product.pack || !Number.isInteger(product.price) || product.price <= 0 || !Number.isInteger(product.stock) || product.stock < 0) {
    return 'Enter a SKU, name, pack, positive price, and non-negative whole stock quantity.';
  }
  if (product.image && !/^\/(?!\/)[\w/.-]+\.(?:webp|png|jpe?g|avif|svg)$/i.test(product.image)) return 'Use a local product image path, such as /images/hydration/blue-raspberry.svg.';
  let message = 'Product saved.';
  update(store => {
    if (!store.categories.some(category => category.id === product.category && category.visibility !== 'Archived')) {
      message = 'Choose an available category.';
      return store;
    }
    if (store.products.some(item => item.sku === product.sku && item.sku !== previousSku)) {
      message = 'This SKU is already in use.';
      return store;
    }
    const products = previousSku ? store.products.map(item => item.sku === previousSku ? product : item) : [...store.products, product];
    const old = store.products.find(item => item.sku === previousSku);
    const action = old ? old.stock === product.stock ? 'Updated product' : 'Adjusted stock ' + old.stock + ' → ' + product.stock : 'Created product';
    return appendLog({ ...store, products }, action, product.sku);
  });
  return message;
}

export function archiveProduct(sku: string, archive: boolean) {
  update(store => appendLog({
    ...store, products: store.products.map(item => item.sku === sku ? {
      ...item, visibility: archive ? 'Archived' : 'Draft', archivedAt: archive ? now() : undefined,
    } : item),
  }, archive ? 'Archived product' : 'Restored product as draft', sku));
}

export function saveCategory(name: string, visibility: 'Visible' | 'Hidden', id?: string) {
  const value = name.trim();
  if (!value || value.length > 40 || value.toLowerCase() === 'all') return 'Enter a category name other than All.';
  let message = 'Category saved.';
  update(store => {
    if (store.categories.some(item => item.id !== id && item.name.toLowerCase() === value.toLowerCase())) {
      message = 'This category name is already in use.';
      return store;
    }
    if (id && !store.categories.some(item => item.id === id && item.visibility !== 'Archived')) {
      message = 'This category is no longer available to edit.';
      return store;
    }
    const category: Category = { id: id ?? crypto.randomUUID(), name: value, visibility };
    const categories = id ? store.categories.map(item => item.id === id ? category : item) : [...store.categories, category];
    return appendLog({ ...store, categories }, id ? 'Updated category' : 'Created category', value);
  });
  return message;
}

export function archiveCategory(id: string, archive: boolean) {
  let message = archive ? 'Category archived.' : 'Category restored as hidden.';
  update(store => {
    const category = store.categories.find(item => item.id === id);
    if (!category) { message = 'Category unavailable.'; return store; }
    if (archive && store.products.some(item => item.category === id && item.visibility !== 'Archived')) {
      message = 'Move the active or draft products to another category before archiving.';
      return store;
    }
    const categories = store.categories.map(item => item.id === id ? {
      ...item, visibility: archive ? 'Archived' as const : 'Hidden' as const, archivedAt: archive ? now() : undefined,
    } : item);
    return appendLog({ ...store, categories }, archive ? 'Archived category' : 'Restored category', category.name);
  });
  return message;
}

export function moveCategory(id: string, direction: -1 | 1) {
  update(store => {
    const active = store.categories.filter(item => item.visibility !== 'Archived');
    const index = active.findIndex(item => item.id === id);
    const target = active[index + direction];
    if (index < 0 || !target) return store;
    const category = active[index];
    const categories = store.categories.map(item => item.id === id ? target : item.id === target.id ? category : item);
    return appendLog({ ...store, categories }, 'Reordered category', category.name);
  });
}

export type OrderAction =
  | { type: 'capture' | 'pack' | 'cancel' }
  | { type: 'track'; carrier: string; number: string; estimate: string }
  | { type: 'delivery'; status: DeliveryStatus }
  | { type: 'note'; note: string }
  | { type: 'refund'; amount: number; reason: string }
  | { type: 'return'; status: 'Approved' | 'Declined' | 'Closed' };

export function operateOrder(id: string, action: OrderAction) {
  let message = 'Order updated.';
  update(store => {
    const order = store.orders.find(item => item.id === id);
    if (!order) { message = 'Order unavailable.'; return store; }
    const date = now();
    const next: Order = { ...order };
    let products = store.products;
    let transactions = store.transactions;
    let event = '';
    const reject = (reason: string): Store => { message = reason; return store; };
    const record = (kind: Transaction['kind'], amount: number, reason?: string) => {
      transactions = [{ id: 'TX-' + crypto.randomUUID().slice(0, 8).toUpperCase(), order: id, kind, amount, status: 'Succeeded', date, reason }, ...transactions];
    };

    switch (action.type) {
      case 'capture':
        if (order.payment !== 'Pending' || order.fulfillment === 'Cancelled') return reject('Only a pending order can be marked paid.');
        next.payment = 'Paid';
        transactions = transactions.map(item => item.order === id && item.kind === 'Payment' && item.status === 'Pending' ? { ...item, status: 'Succeeded', settledAt: date } : item);
        event = 'Payment confirmed';
        break;
      case 'pack':
        if (order.payment !== 'Paid' || order.fulfillment !== 'Unfulfilled') return reject('Confirm payment before packing an unfulfilled order.');
        next.fulfillment = 'Packed'; event = 'Order packed';
        break;
      case 'track':
        if (!['Paid', 'Partially refunded'].includes(order.payment) || !['Packed', 'Shipped'].includes(order.fulfillment) || !action.carrier || !action.number) {
          return reject('Pack a paid order and enter a carrier and tracking number.');
        }
        next.tracking = { carrier: action.carrier, number: action.number, estimate: action.estimate };
        if (order.fulfillment === 'Packed') { next.fulfillment = 'Shipped'; next.delivery = 'In transit'; }
        event = order.fulfillment === 'Packed' ? 'Order shipped' : 'Tracking updated';
        break;
      case 'delivery':
        if (order.fulfillment !== 'Shipped' || !['In transit', 'Out for delivery', 'Delivered', 'Delayed'].includes(action.status)) return reject('A shipment is required to update delivery.');
        if (order.delivery === 'Delivered') return reject('This shipment has already been delivered.');
        next.delivery = action.status; event = action.status;
        break;
      case 'note':
        if (!action.note.trim()) return reject('Enter a note.');
        next.notes = [...order.notes, action.note.trim()]; event = 'Staff note added';
        break;
      case 'refund':
        if (!['Paid', 'Partially refunded'].includes(order.payment) || !Number.isInteger(action.amount) || action.amount <= 0 || action.amount > order.total - order.refunded || !action.reason.trim()) {
          return reject('Enter a reason and an amount within the refundable balance.');
        }
        next.refunded += action.amount;
        next.payment = next.refunded === order.total ? 'Refunded' : 'Partially refunded';
        record('Refund', action.amount, action.reason.trim());
        event = next.payment === 'Refunded' ? 'Order refunded' : 'Partial refund issued';
        break;
      case 'cancel':
        if (order.fulfillment === 'Shipped' || order.fulfillment === 'Cancelled') return reject('Only orders that have not shipped can be cancelled.');
        next.fulfillment = 'Cancelled'; next.delivery = 'Cancelled';
        if (order.payment === 'Pending') {
          next.payment = 'Voided';
          transactions = transactions.map(item => item.order === id && item.status === 'Pending' ? { ...item, status: 'Expired' } : item);
          record('Void', order.total, 'Order cancelled');
        } else if (order.total > order.refunded) {
          record('Refund', order.total - order.refunded, 'Order cancelled');
          next.refunded = order.total; next.payment = 'Refunded';
        }
        products = products.map(item => ({ ...item, stock: item.stock + (order.lines.find(line => line.sku === item.sku)?.quantity ?? 0) }));
        event = 'Order cancelled';
        break;
      case 'return':
        if ((order.returnStatus !== 'Requested' || action.status === 'Closed') && !(order.returnStatus === 'Approved' && action.status === 'Closed')) {
          return reject('This return cannot move to the selected state.');
        }
        next.returnStatus = action.status;
        event = 'Return ' + action.status.toLowerCase();
        break;
    }
    next.timeline = [...next.timeline, { label: event, date }];
    return appendLog({ ...store, products, transactions, orders: store.orders.map(item => item.id === id ? next : item) }, event, id);
  });
  return message;
}
