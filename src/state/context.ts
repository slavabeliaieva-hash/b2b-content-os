import { createContext, useContext } from 'react';
import type { ContentItem, Topic, Workspace } from '../engine/types';

export interface Store {
  workspace: Workspace;
  topics: Topic[];
  /** False when the browser refuses to store data. */
  saved: boolean;
  update: (change: (w: Workspace) => Workspace) => void;
  replace: (w: Workspace) => void;
  saveItem: (item: ContentItem) => void;
  removeItem: (id: string) => void;
}

export const StoreContext = createContext<Store | null>(null);

export const useStore = (): Store => {
  const store = useContext(StoreContext);
  if (!store) throw new Error('useStore must be used inside StoreProvider');
  return store;
};

export interface ToastOptions {
  message: string;
  action?: { label: string; run: () => void };
}

export const ToastContext = createContext<(toast: ToastOptions) => void>(() => {});
export const useToast = () => useContext(ToastContext);
