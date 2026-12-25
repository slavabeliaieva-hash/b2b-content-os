import { useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Workspace } from '../engine/types';
import { StoreContext, type Store } from './context';
import { loadWorkspace, saveWorkspace, workspaceTopics } from './workspace';

export function StoreProvider({ children, initial }: { children: ReactNode; initial?: Workspace }) {
  const [workspace, setWorkspace] = useState<Workspace>(() => initial ?? loadWorkspace());
  const [saved, setSaved] = useState(true);

  useEffect(() => {
    // Mirrors state into storage, and reports back if the browser refuses.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSaved(saveWorkspace(workspace));
  }, [workspace]);

  const store = useMemo<Store>(
    () => ({
      workspace,
      saved,
      topics: workspaceTopics(workspace),
      update: (change) => setWorkspace((w) => change(w)),
      replace: setWorkspace,
      saveItem: (item) =>
        setWorkspace((w) => {
          const next = { ...item, updatedAt: new Date().toISOString() };
          const exists = w.items.some((i) => i.id === item.id);
          return { ...w, items: exists ? w.items.map((i) => (i.id === item.id ? next : i)) : [...w.items, next] };
        }),
      removeItem: (id) => setWorkspace((w) => ({ ...w, items: w.items.filter((i) => i.id !== id) })),
    }),
    [workspace, saved],
  );

  return <StoreContext value={store}>{children}</StoreContext>;
}
