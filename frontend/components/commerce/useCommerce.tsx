'use client';

import { createContext, useContext, useSyncExternalStore } from 'react';
import { initialStore } from '../../lib/commerce/model';
import { snapshot, subscribe } from '../../lib/commerce/preview';

const Enabled = createContext(false);
const serverSnapshot = () => initialStore;

export function CommerceAvailability({ enabled, children }: { enabled: boolean; children: React.ReactNode }) {
  return <Enabled.Provider value={enabled}>{children}</Enabled.Provider>;
}

export function useCommerceEnabled() { return useContext(Enabled); }
export function useCommerce() { return useSyncExternalStore(subscribe, snapshot, serverSnapshot); }
