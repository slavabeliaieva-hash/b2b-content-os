import { Download, Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { CopyButton } from '../components/content';
import { download } from '../components/download';
import { TopicDialog } from '../components/TopicDialog';
import { Button, buttonClass, IconButton, PageHeader, Section, SelectField, TextArea, TextField } from '../components/ui';
import { getIndustry, industries } from '../data/industries';
import { strategyToMarkdown } from '../engine/export';
import { pillarInfo } from '../engine/pillars';
import { platformLabel } from '../engine/platforms';
import { generateStrategy, goals, positionings } from '../engine/strategy';
import { templatesFor } from '../engine/templates';
import { lower, slugify } from '../engine/text';
import type { CompanyProfile, GoalId, Platform, PositioningId, Stage, Topic } from '../engine/types';
import { stageInfo } from '../engine/leads';
import { useStore, useToast } from '../state/context';
import { workspaceTopics } from '../state/workspace';
import { newLink } from './links';

const required: (keyof CompanyProfile)[] = ['company', 'offer', 'audienceRole', 'audienceCompany', 'outcome', 'differentiator'];
const clean = (s: string) => s.trim().replace(/[.\s]+$/, '');

export function StrategyPage() {
  const { workspace, topics, update } = useStore();
  const { strategy, profile } = workspace;
  const toast = useToast();
  const [form, setForm] = useState<CompanyProfile>(profile);
  const [editing, setEditing] = useState<Topic | 'new' | null>(null);
  const configured = required.every((k) => String(profile[k]).trim());
  const total = strategy.pillars.reduce((s, p) => s + p.share, 0);
  const industry = getIndustry(form.industryId);

  const set = <K extends keyof CompanyProfile>(key: K, value: CompanyProfile[K]) => setForm((f) => ({ ...f, [key]: value }));

  const build = (nextProfile: CompanyProfile, seed: number, message: string) => {
    const before = { profile, strategy };
    update((w) => ({ ...w, profile: nextProfile, strategy: generateStrategy(nextProfile, workspaceTopics({ ...w, profile: nextProfile }), seed) }));
    toast({ message, action: { label: 'Undo', run: () => { update((w) => ({ ...w, ...before })); setForm(before.profile); } } });
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const tidy = { ...form };
    for (const k of required) (tidy[k] as string) = clean(String(form[k]));
    setForm(tidy);
    build(tidy, strategy.seed, 'Strategy updated.');
  };

  const toggleGoal = (id: GoalId) => set('goals', form.goals.includes(id) ? form.goals.filter((g) => g !== id) : [...form.goals, id]);
  const setPillar = (id: string, change: { name?: string; share?: number }) =>
    update((w) => ({ ...w, strategy: { ...w.strategy, pillars: w.strategy.pillars.map((p) => (p.id === id ? { ...p, ...change } : p)) } }));
  const setCadence = (platform: Platform, value: number) =>
    update((w) => ({ ...w, strategy: { ...w.strategy, cadence: { ...w.strategy.cadence, [platform]: value } } }));

  const saveTopic = (topic: Topic) => {
    update((w) => {
      const exists = w.customTopics.some((t) => t.id === topic.id);
      return {
        ...w,
        customTopics: exists ? w.customTopics.map((t) => (t.id === topic.id ? topic : t)) : [topic, ...w.customTopics],
        strategy: { ...w.strategy, pillars: w.strategy.pillars.map((p) => (p.topicIds.includes(topic.id) ? p : { ...p, topicIds: [topic.id, ...p.topicIds] })) },
      };
    });
    setEditing(null);
    toast({ message: `“${topic.name}” is available in the studios and the calendar.` });
  };
  const removeTopic = (topic: Topic) => {
    const before = workspace;
    update((w) => ({ ...w, customTopics: w.customTopics.filter((t) => t.id !== topic.id), strategy: { ...w.strategy, pillars: w.strategy.pillars.map((p) => ({ ...p, topicIds: p.topicIds.filter((id) => id !== topic.id), ideas: p.ideas.filter((i) => i.topicId !== topic.id) })) } }));
    toast({ message: 'Topic removed. Drafts that use it are kept.', action: { label: 'Undo', run: () => update(() => before) } });
  };

  const markdown = strategyToMarkdown(profile, strategy);

  return (
    <>
      <PageHeader title="Content strategy" intro="Describe your company once. The strategy feeds the studios, the calendar and the lead generation ideas."
        actions={configured && <><CopyButton text={markdown} label="Copy strategy" /><Button onClick={() => download(`${slugify(profile.company)}-strategy.md`, markdown, 'text/markdown')}><Download size={16} aria-hidden /> Markdown</Button></>} />

      <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <form onSubmit={submit} className="space-y-5">
          <TextField label="Company name" required value={form.company} onChange={(e) => set('company', e.target.value)} placeholder="Millrace" />
          <SelectField label="Industry" value={form.industryId} onChange={(e) => set('industryId', e.target.value)} hint="Decides which ready-made topics you start with.">
            {industries.map((i) => <option key={i.id} value={i.id}>{i.label}</option>)}
          </SelectField>
          <TextArea label="What you sell" required value={form.offer} onChange={(e) => set('offer', e.target.value)} placeholder={industry.defaults.offer} className="min-h-10!" />
          <TextArea label="Who you talk to" required value={form.audienceRole} onChange={(e) => set('audienceRole', e.target.value)} placeholder={industry.defaults.role} hint="Job titles, in the plural." className="min-h-10!" />
          <TextArea label="Where they work" required value={form.audienceCompany} onChange={(e) => set('audienceCompany', e.target.value)} placeholder={industry.defaults.company} className="min-h-10!" />
          <TextArea label="You help them…" required value={form.outcome} onChange={(e) => set('outcome', e.target.value)} placeholder="spot stalled accounts before they cancel" hint="Start with a verb." className="min-h-10!" />
          <TextArea label="Unlike the usual options…" required value={form.differentiator} onChange={(e) => set('differentiator', e.target.value)} placeholder="we watch what customers finish, not how often they log in" className="min-h-10!" />
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium">Goals</legend>
            {goals.map((g) => (
              <label key={g.id} className="flex cursor-pointer items-start gap-2.5 py-1.5 text-sm">
                <input type="checkbox" className="mt-0.5 size-4" checked={form.goals.includes(g.id)} onChange={() => toggleGoal(g.id)} />
                <span>{g.label}<span className="block text-[0.8125rem] text-muted">{g.hint}</span></span>
              </label>
            ))}
          </fieldset>
          <SelectField label="Brand positioning" value={form.positioning} onChange={(e) => set('positioning', e.target.value as PositioningId)} hint={positionings.find((p) => p.id === form.positioning)?.hint}>
            {positionings.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
          </SelectField>
          <Button type="submit" variant="primary" className="w-full">Generate strategy</Button>
        </form>

        {!configured ? (
          <div className="rounded-lg border border-dashed border-field/60 px-8 py-16">
            <p className="max-w-lg font-serif text-3xl leading-tight">Fill in the form and your strategy appears here.</p>
            <p className="mt-3 max-w-md text-muted">You get a positioning statement, content pillars with shares, messaging angles, a posting rhythm and the numbers to watch.</p>
          </div>
        ) : (
          <div className="min-w-0 space-y-12">
            <div>
              <p className="font-serif text-[1.625rem] leading-[1.32] text-pretty sm:text-[1.875rem]">{strategy.statement}</p>
              <Button variant="quiet" className="mt-4 -ml-3" onClick={() => build(profile, strategy.seed + 1, 'Here is another version.')}><RefreshCw size={16} aria-hidden /> Try another version</Button>
            </div>

            <Section title="Content pillars" aside={<span className={`text-sm tabular-nums ${total === 100 ? 'text-muted' : 'text-warn'}`}>{total === 100 ? 'Adds up to 100%' : `Adds up to ${total}%. The calendar scales it to 100%.`}</span>}>
              <div className="mb-2 flex h-3 gap-0.5" aria-hidden="true">
                {strategy.pillars.filter((p) => p.share > 0).map((p) => <span key={p.id} className="rounded-[2px]" style={{ flexGrow: p.share, background: pillarInfo[p.kind].color }} />)}
              </div>
              <ul className="divide-y divide-line">
                {strategy.pillars.map((p) => {
                  const template = templatesFor('linkedin').find((t) => t.kind === p.kind)!;
                  return (
                    <li key={p.id} className="grid grid-cols-1 gap-x-8 gap-y-3 py-6 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
                      <div>
                        <div className="flex items-center gap-2.5">
                          <span aria-hidden="true" className="size-3 shrink-0 rounded-[2px]" style={{ background: pillarInfo[p.kind].color }} />
                          <input aria-label={`Name of the ${pillarInfo[p.kind].label.toLowerCase()} pillar`} value={p.name} onChange={(e) => setPillar(p.id, { name: e.target.value })} className="w-0 min-w-0 flex-1 rounded-sm border-b border-transparent bg-transparent text-lg font-semibold hover:border-field" />
                          <label className="flex items-center text-sm tabular-nums"><span className="sr-only">Share of {p.name} in percent</span>
                            <input type="number" min={0} max={100} step={5} value={p.share} onChange={(e) => setPillar(p.id, { share: Math.max(0, Math.min(100, Math.round(Number(e.target.value)) || 0)) })} className="h-9 w-16 rounded-md border border-field/70 bg-surface px-2 text-right" />
                            <span className="ml-1">%</span>
                          </label>
                        </div>
                        <p className="mt-1.5 text-sm text-muted">{p.purpose}</p>
                      </div>
                      <ul className="space-y-1.5 text-sm">
                        {p.ideas.map((idea) => (
                          <li key={idea.topicId}><Link to={newLink('linkedin', { template: template.id, topic: idea.topicId })} className="underline decoration-field/60 underline-offset-4 hover:decoration-ink">{idea.text}</Link></li>
                        ))}
                      </ul>
                    </li>
                  );
                })}
              </ul>
            </Section>

            <Section title="Messaging angles">
              <dl className="grid gap-x-10 gap-y-7 pt-2 sm:grid-cols-2">
                {strategy.angles.map((a) => (
                  <div key={a.id}><dt className="font-semibold">{a.name}</dt><dd className="mt-1 font-serif text-[1.0625rem] leading-snug">{a.message}</dd><dd className="mt-1.5 text-[0.8125rem] text-muted">Use when {lower(a.useWhen)}</dd></div>
                ))}
              </dl>
            </Section>

            <div className="grid gap-12 sm:grid-cols-2">
              <Section title="Weekly rhythm">
                <div className="space-y-4 pt-1">
                  {(['linkedin', 'x'] as Platform[]).map((p) => (
                    <label key={p} className="flex items-center justify-between gap-4 text-sm">{platformLabel[p]} posts per week
                      <input type="number" min={0} max={7} value={strategy.cadence[p]} onChange={(e) => setCadence(p, Math.max(0, Math.min(7, Math.round(Number(e.target.value)) || 0)))} className="h-9 w-16 rounded-md border border-field/70 bg-surface px-2 text-right tabular-nums" />
                    </label>
                  ))}
                  <Link to="/calendar?plan=1" className={buttonClass('primary', 'w-full')}>Plan 30 days from this strategy</Link>
                </div>
              </Section>
              <Section title="Funnel mix">
                <ul className="space-y-3 pt-1 text-sm">
                  {(Object.keys(strategy.stageMix) as Stage[]).map((s) => (
                    <li key={s}><span className="flex justify-between font-medium"><span>{stageInfo[s].label}</span><span className="tabular-nums">{strategy.stageMix[s]}%</span></span><span className="text-[0.8125rem] text-muted">{stageInfo[s].reader}</span></li>
                  ))}
                </ul>
              </Section>
            </div>

            <Section title="What to measure">
              <ul className="list-disc space-y-1.5 pt-1 pl-5 marker:text-field">{strategy.metrics.map((m) => <li key={m}>{m}</li>)}</ul>
            </Section>

            <Section title="Topics" aside={<Button onClick={() => setEditing('new')}><Plus size={16} aria-hidden /> Add your own topic</Button>}>
              <ul className="divide-y divide-line">
                {topics.map((t) => (
                  <li key={t.id} className="flex items-center justify-between gap-4 py-3">
                    <div className="min-w-0"><p className="font-medium">{t.name}{t.custom && <span className="ml-2 text-[0.8125rem] font-normal text-muted">Yours</span>}</p><p className="text-sm text-muted">{t.problem.charAt(0).toUpperCase() + t.problem.slice(1)}</p></div>
                    {t.custom && <span className="flex"><IconButton label={`Edit ${t.name}`} onClick={() => setEditing(t)}><Pencil size={16} /></IconButton><IconButton label={`Remove ${t.name}`} onClick={() => removeTopic(t)}><Trash2 size={16} /></IconButton></span>}
                  </li>
                ))}
              </ul>
            </Section>
          </div>
        )}
      </div>
      <TopicDialog key={editing === null ? 'closed' : editing === 'new' ? 'new' : editing.id} topic={editing} onClose={() => setEditing(null)} onSave={saveTopic} />
    </>
  );
}
