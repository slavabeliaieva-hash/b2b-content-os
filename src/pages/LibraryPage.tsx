import { CopyPlus, Search, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CopyButton, Highlighted, PillarTag, PlatformMark, StatusTag, statusLabel } from '../components/content';
import { buttonClass, EmptyState, IconButton, PageHeader, Segmented } from '../components/ui';
import { newId } from '../engine/calendar';
import { formatDate } from '../engine/dates';
import { itemText } from '../engine/export';
import type { ContentItem, ItemStatus, Platform } from '../engine/types';
import { useStore, useToast } from '../state/context';
import { itemLink } from './links';

const PAGE = 25;

export function LibraryPage() {
  const { workspace, saveItem, removeItem, update } = useStore();
  const toast = useToast();
  const [query, setQuery] = useState('');
  const [platform, setPlatform] = useState<'all' | Platform>('all');
  const [status, setStatus] = useState<'all' | 'unscheduled' | ItemStatus>('all');
  const [limit, setLimit] = useState(PAGE);

  const needle = query.trim().toLowerCase();
  const items = workspace.items
    .filter((i) => (platform === 'all' || i.platform === platform) && (status === 'all' || (status === 'unscheduled' ? !i.date : i.status === status)))
    .filter((i) => !needle || `${i.title}\n${i.parts.join('\n')}`.toLowerCase().includes(needle))
    .sort((a, b) => Number(Boolean(a.date)) - Number(Boolean(b.date)) || (a.date ?? '').localeCompare(b.date ?? '') || b.updatedAt.localeCompare(a.updatedAt));

  const duplicate = (item: ContentItem) => {
    saveItem({ ...item, id: newId(), title: `${item.title} (copy)`, status: 'draft', date: undefined, time: undefined, generated: undefined });
    toast({ message: 'Copy saved without a date.' });
  };
  const remove = (item: ContentItem) => {
    const before = workspace;
    removeItem(item.id);
    toast({ message: 'Draft deleted.', action: { label: 'Undo', run: () => update(() => before) } });
  };

  return (
    <>
      <PageHeader title="Library" intro="Every post and thread in one place, with undated drafts first."
        actions={<><Link to="/linkedin" className={buttonClass()}><PlatformMark platform="linkedin" /> New post</Link><Link to="/x" className={buttonClass()}><PlatformMark platform="x" /> New post</Link></>} />
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="relative min-w-52 flex-1">
          <Search size={16} aria-hidden className="pointer-events-none absolute top-3 left-3 text-muted" />
          <input type="search" aria-label="Search drafts" placeholder="Search titles and text" value={query} onChange={(e) => setQuery(e.target.value)} className="h-10 w-full rounded-md border border-field/70 bg-surface pr-3 pl-9 text-base sm:text-sm" />
        </div>
        <Segmented label="Platform" value={platform} onChange={setPlatform} options={[{ value: 'all', label: 'All' }, { value: 'linkedin', label: 'LinkedIn' }, { value: 'x', label: 'X' }]} />
        <select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className="h-10 rounded-md border border-field/70 bg-surface px-3 text-sm">
          <option value="all">Any status</option><option value="unscheduled">Without a date</option>{Object.entries(statusLabel).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>
      <p className="mb-2 text-sm text-muted" aria-live="polite">{items.length} {items.length === 1 ? 'item' : 'items'}</p>
      {items.length === 0 ? <EmptyState title={workspace.items.length ? 'No matches' : 'Your library is empty'}>{workspace.items.length ? 'Try another word or remove a filter.' : 'Write a post in one of the studios, or plan 30 days in the calendar.'}</EmptyState> : (
        <ul className="divide-y divide-line border-y border-line">
          {items.slice(0, limit).map((i) => (
            <li key={i.id} className="grid gap-x-6 gap-y-2 py-4 md:grid-cols-[minmax(0,1fr)_7rem_auto] md:items-center">
              <div className="min-w-0">
                <Link to={itemLink(i)} className="flex items-start gap-2 font-medium hover:underline hover:underline-offset-4"><PlatformMark platform={i.platform} className="mt-0.5" />{i.title}</Link>
                <p className="mt-1 line-clamp-1 text-sm text-muted"><Highlighted text={i.parts[0].replace(/\n+/g, ' ')} /></p>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1"><StatusTag status={i.status} /><PillarTag kind={i.pillarKind} />{i.parts.length > 1 && <span className="text-[0.8125rem] text-muted">{i.parts.length} posts</span>}</div>
              </div>
              <p className="text-sm text-muted tabular-nums">{i.date ? formatDate(i.date) : 'No date'}</p>
              <div className="flex items-center gap-1"><CopyButton variant="quiet" text={itemText(i)} /><IconButton label={`Duplicate ${i.title}`} onClick={() => duplicate(i)}><CopyPlus size={17} /></IconButton><IconButton label={`Delete ${i.title}`} onClick={() => remove(i)}><Trash2 size={17} /></IconButton></div>
            </li>
          ))}
        </ul>
      )}
      {items.length > limit && <div className="mt-6 text-center"><button type="button" className={buttonClass()} onClick={() => setLimit(limit + PAGE)}>Show more</button></div>}
    </>
  );
}
