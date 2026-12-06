import { beforeEach, describe, expect, it, vi } from 'vitest';
import { initialStore, productPath, sampleEmail, sampleName } from './model';
import { acceptCartPrices, buyAgain, signIn, snapshot, submitPreviewOrder, update, updateCart } from './preview';
import { archiveCategory, archiveProduct, operateOrder, saveCategory, saveProduct } from './staff';

const product = initialStore.products.find(item => item.visibility === 'Active' && item.stock > 3)!;
const address = initialStore.profiles[sampleEmail].addresses[0];

beforeEach(() => {
  const data = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
  });
  update(() => structuredClone(initialStore));
});

describe('commerce preview', () => {
  it('keeps existing product URLs when staff rename a category and guards products in hidden categories', () => {
    const path = productPath(product);
    const category = snapshot().categories.find(item => item.id === product.category)!;
    expect(saveCategory('Performance drinks', 'Visible', category.id)).toBe('Category saved.');
    expect(productPath(snapshot().products.find(item => item.sku === product.sku)!)).toBe(path);
    expect(archiveCategory(category.id, true)).toContain('Move the active or draft products');
    expect(updateCart(product.sku, 1)).toBe('Quantity updated.');
    saveCategory('Performance drinks', 'Hidden', category.id);
    signIn(sampleEmail, sampleName);
    expect(snapshot().cart).toHaveLength(0);
    expect(updateCart(product.sku, 1)).toBe('That quantity is unavailable.');
  });

  it('adds previous purchases at the current price and reports quantities no longer available', () => {
    signIn(sampleEmail, sampleName);
    const order = snapshot().orders.find(item => item.customer === sampleEmail)!;
    const previous = snapshot().products.find(item => item.sku === order.lines[0].sku)!;
    saveProduct({ ...previous, price: 500, stock: 1 }, previous.sku);
    expect(buyAgain(order.id)).toBe(1);
    expect(snapshot().cart[0]).toMatchObject({ sku: previous.sku, quantity: 1, price: 500 });
    expect(snapshot().cartNotice).toContain('could not be added');
  });

  it('holds a guest cart and requires review after a price change', () => {
    updateCart(product.sku, 2);
    expect(submitPreviewOrder(address, 'standard', 'approved').order).toBeUndefined();
    signIn(sampleEmail, sampleName);
    expect(snapshot().cart[0].quantity).toBe(2);
    saveProduct({ ...product, price: product.price + 100 }, product.sku);
    expect(submitPreviewOrder(address, 'standard', 'approved').order).toBeUndefined();
    acceptCartPrices();
    const order = submitPreviewOrder(address, 'standard', 'approved').order;
    expect(order?.lines[0]).toMatchObject({ sku: product.sku, quantity: 2, price: product.price + 100 });
    expect(submitPreviewOrder(address, 'standard', 'approved').order).toBeUndefined();
    expect(snapshot().products.find(item => item.sku === product.sku)?.stock).toBe(product.stock - 2);
  });

  it('keeps the cart and blocks a second payment while the previous result is unknown', () => {
    signIn(sampleEmail, sampleName);
    updateCart(product.sku, 1);
    const oldCount = snapshot().transactions.length;
    expect(submitPreviewOrder(address, 'express', 'unknown').error).toContain('unknown');
    expect(submitPreviewOrder(address, 'express', 'approved').error).toContain('previous payment');
    expect(snapshot().cart).toHaveLength(1);
    expect(snapshot().transactions).toHaveLength(oldCount + 1);
  });

  it('cancels and voids a pending order once and releases its stock', () => {
    signIn(sampleEmail, sampleName);
    updateCart(product.sku, 2);
    const order = submitPreviewOrder(address, 'standard', 'pending').order!;
    expect(operateOrder(order.id, { type: 'pack' })).toContain('Confirm payment');
    expect(operateOrder(order.id, { type: 'cancel' })).toBe('Order updated.');
    expect(operateOrder(order.id, { type: 'cancel' })).toContain('Only orders');
    expect(snapshot().products.find(item => item.sku === product.sku)?.stock).toBe(product.stock);
    expect(snapshot().orders.find(item => item.id === order.id)).toMatchObject({ payment: 'Voided', fulfillment: 'Cancelled' });
    expect(snapshot().transactions.filter(item => item.order === order.id && item.kind === 'Void')).toHaveLength(1);
  });

  it('restores archived items as draft while retaining historical order lines', () => {
    signIn(sampleEmail, sampleName);
    updateCart(product.sku, 1);
    const order = submitPreviewOrder(address, 'standard', 'approved').order!;
    archiveProduct(product.sku, true);
    expect(updateCart(product.sku, 1)).toBe('That quantity is unavailable.');
    archiveProduct(product.sku, false);
    expect(snapshot().products.find(item => item.sku === product.sku)?.visibility).toBe('Draft');
    expect(snapshot().orders.find(item => item.id === order.id)?.lines[0].name).toBe(product.name);
  });
});
