'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';
import CartView from './CartView';
import ProductSearch from './ProductSearch';
import StoreDrawer from './StoreDrawer';

type Panel = 'cart' | 'search';
const PanelControl = createContext<(next: Panel) => void>(() => {});

export function useStorePanels() {
  return useContext(PanelControl);
}

export default function StorePanels({ commerceEnabled, children }: { commerceEnabled: boolean; children: ReactNode }) {
  const [panel, setPanel] = useState<Panel | null>(null);
  const close = () => setPanel(null);

  return <PanelControl.Provider value={next => { if (next === 'search' || commerceEnabled) setPanel(next); }}>
    {children}
    {panel === 'cart' && <StoreDrawer key="cart" title="Your cart" onClose={close}><CartView onClose={close} /></StoreDrawer>}
    {panel === 'search' && <StoreDrawer key="search" title="Search" onClose={close}><ProductSearch onClose={close} /></StoreDrawer>}
  </PanelControl.Provider>;
}
