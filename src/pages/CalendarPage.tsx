import { CalendarPlus, ChevronLeft, ChevronRight, Download, Plus } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Highlighted, PillarTag, PlatformMark, StatusTag, statusLabel } from '../components/content';
import { download } from '../components/download';
import { Button, buttonClass, Dialog, EmptyState, IconButton, PageHeader, Segmented, SelectField, TextField } from '../components/ui';
import { getIndustry } from '../data/industries';
import { byDate, generateCalendar, mergeCalendar, PLATFORM_TIMES } from '../engine/calendar';
import { addMonths, formatDate, isISODate, monthGrid, todayISO, weekday } from '../engine/dates';
import { toCSV, toICS } from '../engine/export';
import { pillarInfo } from '../engine/pillars';
import { getTemplate } from '../engine/templates';
import type { ContentItem, ItemStatus, Platform } from '../engine/types';
import { useStore, useToast } from '../state/context';
import { findTopic } from '../state/workspace';
import { itemLink, newLink } from './links';

type Filter = 'all' | Platform;

function PlanDialog({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: (start: string) => void }) {
  const { workspace, topics, update } = useStore();
  const toast = useToast();
  const [start, setStart] = useState(todayISO);
  const [linkedin, setLinkedin] = useState(workspace.strategy.cadence.linkedin);
  const [x, setX] = useState(workspace.strategy.cadence.x);
  const [weekends, setWeekends] = useState(false);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!isISODate(start)) return;
    const before = workspace;
    const { profile, voice, strategy } = workspace;
    const planned = generateCalendar({ profile, voice, strategy, topics, industryLabel: getIndustry(profile.industryId).label, start, cadence: { linkedin, x }, includeWeekends: weekends });
    const items = mergeCalendar(workspace.items, planned, start);
    const kept = new Set(workspace.items.map((i) => i.id));
    const added = items.filter((i) => !kept.has(i.id)).length;
    update((w) => ({ ...w, items }));
    toast({ message: `${added} posts planned.`, action: { label: 'Undo', run: () => update(() => before) } });
    onDone(start);
  };

  return (
    <Dialog open={open} onClose={onClose} title="Plan 30 days">
      <form onSubmit={submit} className="space-y-5">
        <TextField label="Start on" type="date" required value={start} onChange={(e) => setStart(e.target.value)} />
        <div className="grid grid-cols-2 gap-4">
          <TextField label="LinkedIn per week" type="number" min={0} max={7} required value={linkedin} onChange={(e) => setLinkedin(Number(e.target.value))} />
          <TextField label="X per week" type="number" min={0} max={7} required value={x} onChange={(e) => setX(Number(e.target.value))} />
        </div>
        <label className="flex items-center gap-2.5 text-sm"><input type="checkbox" className="size-4" checked={weekends} onChange={(e) => setWeekends(e.target.checked)} /> Include weekends</label>
        <p className="text-sm text-muted">Every post comes with a first draft. Posts you have edited, marked ready or published stay where they are. Only untouched generated drafts in this period are replaced.</p>
        <div className="flex justify-end gap-2"><Button onClick={onClose}>Cancel</Button><Button type="submit" variant="primary" disabled={linkedin + x === 0}>Plan 30 days</Button></div>
      </form>
    </Dialog>
  );
}

function ItemDialog({ item, onClose }: { item: ContentItem | undefined; onClose: () => void }) {
  const { workspace, saveItem, removeItem, update } = useStore();
  const toast = useToast();
  // Any change made here is a decision by the author, so the planner must not replace the post later.
  const change = (patch: Partial<ContentItem>) => item && saveItem({ ...item, ...patch, generated: undefined });
  const remove = () => {
    if (!item) return;
    const before = workspace;
    removeItem(item.id);
    onClose();
    toast({ message: 'Post deleted.', action: { label: 'Undo', run: () => update(() => before) } });
  };
  return (
    <Dialog wide open={Boolean(item)} onClose={onClose} title={item?.title ?? ''}>
      {item && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm"><PlatformMark platform={item.platform} /><PillarTag kind={item.pillarKind} /><span className="text-muted">{findTopic(item.topicId, workspace.customTopics)?.name}</span><span className="text-muted">{getTemplate(item.templateId)?.name}</span></div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <TextField label="Date" type="date" value={item.date ?? ''} onChange={(e) => isISODate(e.target.value) && change({ date: e.target.value })} />
            <TextField label="Time" type="time" value={item.time ?? ''} onChange={(e) => e.target.value && change({ time: e.target.value })} />
            <SelectField label="Status" value={item.status} onChange={(e) => change({ status: e.target.value as ItemStatus })}>{Object.entries(statusLabel).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</SelectField>
          </div>
          <div className="max-h-80 space-y-4 overflow-y-auto rounded-md bg-canvas p-5 text-[0.9375rem]" tabIndex={0} role="region" aria-label="Post text">
            {item.parts.map((p, i) => <p key={i} className="break-words whitespace-pre-wrap">{item.parts.length > 1 && <span className="mr-2 text-muted tabular-nums">{i + 1}.</span>}<Highlighted text={p} /></p>)}
          </div>
          <div className="flex flex-wrap justify-between gap-2">
            <Button variant="danger" onClick={remove}>Delete</Button>
            <span className="flex flex-wrap gap-2"><Button onClick={() => { change({ date: undefined, time: undefined }); onClose(); toast({ message: 'Moved to your library without a date.' }); }}>Unschedule</Button><Link to={itemLink(item)} className={buttonClass('primary')}>Edit in studio</Link></span>
          </div>
        </div>
      )}
    </Dialog>
  );
}

export function CalendarPage() {
  const { workspace, topics, saveItem } = useStore();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const today = todayISO();
  const [month, setMonth] = useState(today);
  const [view, setView] = useState<'month' | 'list'>(() => (window.matchMedia?.('(max-width: 767px)').matches ? 'list' : 'month'));
  const [platform, setPlatform] = useState<Filter>('all');
  const [topicId, setTopicId] = useState('all');
  const [openId, setOpenId] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const planning = params.has('plan');
  const setPlanning = (on: boolean) => setParams(on ? { plan: '1' } : {}, { replace: true });

  const scheduled = useMemo(
    () => workspace.items.filter((i) => i.date && (platform === 'all' || i.platform === platform) && (topicId === 'all' || i.topicId === topicId)).sort(byDate),
    [workspace.items, platform, topicId],
  );
  const days = monthGrid(month);
  const visible = scheduled.filter((i) => i.date!.slice(0, 7) === month.slice(0, 7));
  const dates = [...new Set(visible.map((i) => i.date!))];

  const move = (id: string, date: string) => {
    setOver(null);
    const item = workspace.items.find((i) => i.id === id);
    if (!item || item.date === date) return;
    saveItem({ ...item, date, generated: undefined });
    toast({ message: `Moved to ${formatDate(date)}.`, action: { label: 'Undo', run: () => saveItem(item) } });
  };

  return (
    <>
      <PageHeader title="Content calendar" intro="Plan a month in one step, then move, edit and finish each post."
        actions={<>
          <Button onClick={() => download('content-calendar.csv', toCSV(scheduled, [...workspace.customTopics, ...topics]), 'text/csv')} disabled={!scheduled.length}><Download size={16} aria-hidden /> CSV</Button>
          <Button onClick={() => download('content-calendar.ics', toICS(scheduled), 'text/calendar')} disabled={!scheduled.length}><Download size={16} aria-hidden /> Calendar file</Button>
          <Button variant="primary" onClick={() => setPlanning(true)}><CalendarPlus size={16} aria-hidden /> Plan 30 days</Button>
        </>} />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1">
          <IconButton label="Previous month" onClick={() => setMonth(addMonths(month, -1))}><ChevronLeft size={20} /></IconButton>
          <h2 className="min-w-44 text-center font-serif text-2xl" aria-live="polite">{formatDate(month, { month: 'long', year: 'numeric' })}</h2>
          <IconButton label="Next month" onClick={() => setMonth(addMonths(month, 1))}><ChevronRight size={20} /></IconButton>
          <Button variant="quiet" onClick={() => setMonth(today)}>Today</Button>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <select aria-label="Filter by topic" value={topicId} onChange={(e) => setTopicId(e.target.value)} className="h-10 max-w-44 rounded-md border border-field/70 bg-surface px-3 text-sm"><option value="all">All topics</option>{topics.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
          <Segmented label="Platform" value={platform} onChange={setPlatform} options={[{ value: 'all', label: 'All' }, { value: 'linkedin', label: 'LinkedIn' }, { value: 'x', label: 'X' }]} />
          <Segmented label="View" value={view} onChange={setView} options={[{ value: 'month', label: 'Month' }, { value: 'list', label: 'List' }]} />
        </div>
      </div>

      {view === 'month' ? (
        <div className="relative overflow-x-auto">
          <div className="min-w-[52rem]">
            <div className="grid grid-cols-7">{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <div key={d} className="px-2 pb-1.5 text-sm text-muted">{d}</div>)}</div>
            <div className="grid grid-cols-7 gap-px overflow-hidden rounded-lg border border-line bg-line">
              {days.map((d) => {
                const outside = d.slice(0, 7) !== month.slice(0, 7);
                return (
                  <div key={d} className={`group/day min-h-32 p-1.5 ${over === d ? 'bg-marker/50' : outside || weekday(d) > 4 ? 'bg-canvas' : 'bg-surface'}`}
                    onDragOver={(e) => { e.preventDefault(); if (over !== d) setOver(d); }} onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setOver(null)} onDrop={(e) => { e.preventDefault(); move(e.dataTransfer.getData('text/plain'), d); }}>
                    <div className="mb-1 flex h-7 items-center justify-between">
                      <span className={`px-1 text-sm tabular-nums ${d === today ? 'rounded-[3px] bg-marker font-semibold text-marker-ink' : outside ? 'text-muted' : ''}`}>{Number(d.slice(8))}</span>
                      <Link to={newLink(platform === 'x' ? 'x' : 'linkedin', { date: d })} aria-label={`Write a post for ${formatDate(d)}`} title="Write a post for this day" className="grid size-7 place-items-center rounded-md opacity-0 group-hover/day:opacity-100 hover:bg-raised focus-visible:opacity-100"><Plus size={15} /></Link>
                    </div>
                    <ul className="space-y-1">
                      {scheduled.filter((i) => i.date === d).map((i) => (
                        <li key={i.id}>
                          <button type="button" draggable onDragStart={(e) => { e.dataTransfer.setData('text/plain', i.id); e.dataTransfer.effectAllowed = 'move'; }} onDragEnd={() => setOver(null)} onClick={() => setOpenId(i.id)}
                            title={`${i.title} (${pillarInfo[i.pillarKind].label}, ${statusLabel[i.status]})`}
                            className={`flex w-full gap-1.5 rounded-[4px] border border-line border-l-4 bg-surface px-1.5 py-1 text-left text-xs leading-snug hover:border-ink ${i.status === 'published' ? 'opacity-70' : ''}`} style={{ borderLeftColor: pillarInfo[i.pillarKind].color }}>
                            <PlatformMark platform={i.platform} className="h-4! min-w-4! text-[0.5625rem]!" /><span className="line-clamp-2 min-w-0">{i.title}</span><span className="sr-only">, {formatDate(d)}, {pillarInfo[i.pillarKind].label}, {statusLabel[i.status]}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1">{workspace.strategy.pillars.map((p) => <PillarTag key={p.id} kind={p.kind} />)}<span className="text-[0.8125rem] text-muted">Drag a post to move it, or open it to change the date.</span></div>
        </div>
      ) : dates.length === 0 ? (
        <EmptyState title="Nothing planned this month">Plan 30 days to fill the calendar with first drafts.</EmptyState>
      ) : (
        <ol className="divide-y divide-line border-y border-line">
          {dates.map((d) => (
            <li key={d} className="grid gap-x-6 py-4 sm:grid-cols-[8rem_minmax(0,1fr)]">
              <p className={`text-sm font-medium ${d === today ? 'text-ink' : 'text-muted'}`}>{d === today ? <span className="rounded-[3px] bg-marker px-1.5 py-0.5 text-marker-ink">Today</span> : formatDate(d)}</p>
              <ul>
                {visible.filter((i) => i.date === d).map((i) => (
                  <li key={i.id}>
                    <button type="button" onClick={() => setOpenId(i.id)} className="flex w-full items-start gap-3 rounded-md py-2 text-left hover:underline hover:underline-offset-4 sm:px-2">
                      <PlatformMark platform={i.platform} className="mt-0.5" />
                      <span className="min-w-0 flex-1"><span className="font-medium">{i.title}</span><span className="mt-0.5 flex flex-wrap gap-x-4 text-[0.8125rem] text-muted"><span className="tabular-nums">{i.time ?? PLATFORM_TIMES[i.platform]}</span><PillarTag kind={i.pillarKind} /><span>{getTemplate(i.templateId)?.name}</span></span></span>
                      <StatusTag status={i.status} />
                    </button>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      )}

      <PlanDialog key={planning ? 'open' : 'closed'} open={planning} onClose={() => setPlanning(false)} onDone={(start) => { setMonth(start); setPlanning(false); }} />
      <ItemDialog item={workspace.items.find((i) => i.id === openId)} onClose={() => setOpenId(null)} />
    </>
  );
}
