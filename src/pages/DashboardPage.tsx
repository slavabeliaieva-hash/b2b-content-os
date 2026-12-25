import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Highlighted, PillarTag, PlatformMark, StatusTag } from '../components/content';
import { buttonClass, EmptyState, Section } from '../components/ui';
import { byDate } from '../engine/calendar';
import { addDays, formatDate, todayISO, weekday } from '../engine/dates';
import { pillarInfo } from '../engine/pillars';
import { platformLabel } from '../engine/platforms';
import { findPlaceholders } from '../engine/text';
import type { ContentItem, Platform } from '../engine/types';
import { useStore } from '../state/context';
import { itemLink } from './links';

const plural = (n: number, one: string, many = `${one}s`) => `${n === 0 ? 'No' : n} ${n === 1 ? one : many}`;

/** Two lanes over fourteen days: shows the publishing rhythm, and the gaps in it. */
function RunSheet({ items, today }: { items: ContentItem[]; today: string }) {
  const days = Array.from({ length: 14 }, (_, i) => addDays(today, i));
  return (
    <div className="relative -mx-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0" tabIndex={0} role="region" aria-label="The next 14 days">
      <table className="w-full min-w-[60rem] table-fixed border-separate border-spacing-x-1 border-spacing-y-1.5">
        <thead>
          <tr>
            <th className="w-20"><span className="sr-only">Platform</span></th>
            {days.map((d) => (
              <th key={d} scope="col" className={`pb-1 text-left text-[0.8125rem] font-normal ${weekday(d) > 4 ? 'text-muted/80' : 'text-muted'}`}>
                {d === today
                  ? <span className="rounded-[3px] bg-marker px-1.5 py-0.5 font-semibold text-marker-ink">Today</span>
                  : <>{formatDate(d, { weekday: 'short' })} <span className="tabular-nums">{formatDate(d, { day: 'numeric' })}</span></>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {(['linkedin', 'x'] as Platform[]).map((platform) => (
            <tr key={platform}>
              <th scope="row" className="text-left text-sm font-medium">{platformLabel[platform]}</th>
              {days.map((d) => {
                const posts = items.filter((i) => i.date === d && i.platform === platform);
                return (
                  <td key={d} className={`h-24 rounded-[4px] align-top ${posts.length ? '' : weekday(d) > 4 ? '' : 'bg-raised/60'}`}>
                    {posts.slice(0, 1).map((p) => (
                      <Link key={p.id} to={itemLink(p)} title={p.title} className="flex h-24 flex-col overflow-hidden rounded-[4px] bg-surface shadow-xs hover:ring-2 hover:ring-accent">
                        <span aria-hidden="true" className="h-1.5 shrink-0" style={{ background: pillarInfo[p.pillarKind].color }} />
                        <span className="line-clamp-4 px-1.5 pt-1.5 text-xs leading-[1.3] break-words hyphens-auto">{p.title}</span>
                        <span className="sr-only">, {pillarInfo[p.pillarKind].label}{posts.length > 1 ? `, and ${posts.length - 1} more` : ''}</span>
                      </Link>
                    ))}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function DashboardPage() {
  const { workspace } = useStore();
  const today = todayISO();
  const scheduled = workspace.items.filter((i) => i.date).sort(byDate);
  const upcoming = scheduled.filter((i) => i.date! >= today && i.status !== 'published');
  const week = upcoming.filter((i) => i.date! < addDays(today, 7));
  const open = week.filter((i) => findPlaceholders(i.parts.join('\n')).length > 0);
  const overdue = scheduled.filter((i) => i.date! < today && i.status !== 'published');
  const month = scheduled.filter((i) => i.date! >= today && i.date! < addDays(today, 30));
  const totalShare = workspace.strategy.pillars.reduce((s, p) => s + p.share, 0) || 1;

  return (
    <>
      <header className="mb-9">
        <p className="text-muted">{formatDate(today, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        <h1 className="mt-1 max-w-4xl font-serif text-[2.25rem] leading-[1.08] tracking-[-0.02em] sm:text-[3.25rem]">
          {plural(week.length, 'post')} planned for the next seven days.{' '}
          {week.length > 0 && <span className="text-muted">{open.length ? `${open.length} still ${open.length === 1 ? 'needs' : 'need'} your details.` : 'All of them are complete.'}</span>}
        </h1>
      </header>

      {month.length === 0 ? (
        <EmptyState title="Your calendar is empty">
          <p>Describe your company first, then plan 30 days of posts in one step.</p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Link to="/strategy" className={buttonClass('primary')}>Set up your strategy</Link>
            <Link to="/calendar?plan=1" className={buttonClass()}>Plan 30 days</Link>
          </div>
        </EmptyState>
      ) : <RunSheet items={scheduled} today={today} />}

      <div className="mt-12 grid gap-12 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Section title="Up next" aside={<Link to="/calendar" className={buttonClass('quiet')}>Open calendar <ArrowRight size={16} aria-hidden /></Link>}>
          {upcoming.length === 0 ? <p className="py-4 text-muted">Nothing is scheduled.</p> : (
            <ul className="divide-y divide-line">
              {upcoming.slice(0, 5).map((i) => (
                <li key={i.id}>
                  <Link to={itemLink(i)} className="group grid gap-x-5 gap-y-1 py-4 sm:grid-cols-[6.5rem_minmax(0,1fr)_auto]">
                    <span className="text-sm text-muted tabular-nums">{i.date === today ? 'Today' : formatDate(i.date!)}<br className="hidden sm:block" /> {i.time}</span>
                    <span className="min-w-0">
                      <span className="flex items-start gap-2 font-medium group-hover:underline group-hover:underline-offset-4"><PlatformMark platform={i.platform} className="mt-0.5" />{i.title}</span>
                      <span className="mt-1 line-clamp-2 text-sm text-muted"><Highlighted text={i.parts[0].replace(/\n+/g, ' ')} /></span>
                    </span>
                    <span className="flex items-center gap-3 sm:flex-col sm:items-end sm:gap-1.5"><StatusTag status={i.status} /><PillarTag kind={i.pillarKind} /></span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <div className="space-y-12">
          <Section title="Pillar balance" aside={<Link to="/strategy" className={buttonClass('quiet')}>Adjust</Link>}>
            <p className="mb-4 text-sm text-muted">Share of the next 30 days. The vertical line marks your target.</p>
            <ul className="space-y-3.5">
              {workspace.strategy.pillars.map((p) => {
                const actual = month.length ? Math.round((month.filter((i) => i.pillarKind === p.kind).length / month.length) * 100) : 0;
                const target = Math.round((p.share / totalShare) * 100);
                return (
                  <li key={p.id} title={`${pillarInfo[p.kind].label}: ${actual}% planned, ${target}% target`}>
                    <div className="flex justify-between gap-3 text-sm"><PillarTag kind={p.kind} /><span className="tabular-nums">{actual}% <span className="text-muted">of {target}%</span></span></div>
                    <div className="relative mt-1.5 h-2 rounded-[2px] bg-raised">
                      <div className="h-full rounded-r-[4px]" style={{ width: `${Math.min(100, actual * 2)}%`, background: pillarInfo[p.kind].color }} />
                      <div className="absolute -top-1 h-4 w-0.5 bg-ink" style={{ left: `${Math.min(100, target * 2)}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          </Section>

          {(open.length > 0 || overdue.length > 0) && (
            <Section title="Needs your attention">
              <ul className="space-y-2 text-sm">
                {overdue.map((i) => <li key={i.id}><Link to={itemLink(i)} className="underline decoration-line underline-offset-4 hover:decoration-ink">{i.title}</Link> <span className="text-muted">was due {formatDate(i.date!)}</span></li>)}
                {open.map((i) => <li key={i.id}><Link to={itemLink(i)} className="underline decoration-line underline-offset-4 hover:decoration-ink">{i.title}</Link> <span className="text-muted">has {plural(findPlaceholders(i.parts.join('\n')).length, 'gap').toLowerCase()} to fill</span></li>)}
              </ul>
            </Section>
          )}
        </div>
      </div>
    </>
  );
}
