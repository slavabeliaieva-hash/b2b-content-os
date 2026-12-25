import { Plus, Repeat2, Save, Sparkles, Trash2 } from 'lucide-react';
import { useId, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CheckList, CopyButton, Highlighted, statusLabel } from '../components/content';
import { Button, EmptyState, IconButton, PageHeader, SelectField, TextField } from '../components/ui';
import { getIndustry } from '../data/industries';
import { analyze } from '../engine/analyze';
import { newId, PLATFORM_TIMES } from '../engine/calendar';
import { isISODate } from '../engine/dates';
import { itemText, toPrompt } from '../engine/export';
import { LINKEDIN_FOLD, numberThread, splitIntoThread, X_LIMIT, xLength } from '../engine/platforms';
import { compose, ctas, getTemplate, hooks, templatesFor, type TemplateCategory } from '../engine/templates';
import type { ContentItem, ItemStatus, Platform } from '../engine/types';
import { completeProfile } from '../engine/profile';
import { applyVoice } from '../engine/voice';
import { useStore, useToast } from '../state/context';
import { findTopic } from '../state/workspace';
import { itemLink } from './links';

type Panel = 'template' | 'hook' | 'cta';
const categories: TemplateCategory[] = ['Educational', 'Storytelling', 'Opinion', 'Proof', 'Lead generation'];
const intents = { conversation: 'Start a conversation', reach: 'Reach more people', lead: 'Generate a lead' } as const;

const option = (active: boolean) => `block w-full rounded-md border px-3 py-2.5 text-left text-sm ${active ? 'border-accent bg-surface ring-1 ring-accent' : 'border-transparent hover:bg-raised'}`;

function LinkedInPreview({ text, company }: { text: string; company: string }) {
  const [open, setOpen] = useState(false);
  const folds = text.length > LINKEDIN_FOLD;
  return (
    <div className="rounded-lg border border-line bg-surface p-4">
      <div className="mb-3 flex items-center gap-3">
        <span aria-hidden="true" className="grid size-11 place-items-center rounded-full bg-raised font-serif text-lg">{(company || 'Y').charAt(0)}</span>
        <div className="text-sm leading-tight"><p className="font-semibold">{company || 'Your company'}</p><p className="text-[0.8125rem] text-muted">Now</p></div>
      </div>
      <p className="text-sm leading-normal break-words whitespace-pre-wrap"><Highlighted text={open || !folds ? text : `${text.slice(0, LINKEDIN_FOLD).trimEnd()}…`} /></p>
      {folds && <button type="button" onClick={() => setOpen(!open)} className="mt-1 min-h-8 text-sm text-muted hover:text-ink hover:underline">{open ? 'Show less' : 'See more'}</button>}
    </div>
  );
}

function XPreview({ parts, company }: { parts: string[]; company: string }) {
  return (
    <ol className="rounded-lg border border-line bg-surface p-4">
      {numberThread(parts).map((p, i) => (
        <li key={i} className="flex gap-3">
          <div className="flex flex-col items-center"><span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-raised font-serif">{(company || 'Y').charAt(0)}</span>{i < parts.length - 1 && <span aria-hidden="true" className="w-px flex-1 bg-line" />}</div>
          <div className="min-w-0 pb-5 text-sm"><p className="font-semibold">{company || 'Your company'}</p><p className="leading-normal break-words whitespace-pre-wrap"><Highlighted text={p} /></p></div>
        </li>
      ))}
    </ol>
  );
}

export function StudioPage({ platform }: { platform: Platform }) {
  const { workspace, topics, saveItem, removeItem, replace } = useStore();
  const { profile, voice, customTopics } = workspace;
  const toast = useToast();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const templates = templatesFor(platform);
  const industryLabel = getIndustry(profile.industryId).label;
  const titleId = useId();

  const [existing] = useState(() => workspace.items.find((i) => i.id === params.get('item') && i.platform === platform));
  const missing = params.has('item') && !existing;

  const [initial] = useState(() => {
    const wanted = existing?.templateId ?? params.get('template') ?? '';
    const template = templates.find((t) => t.id === wanted) ?? templates[0];
    const topic = findTopic(existing?.topicId ?? params.get('topic') ?? '', customTopics) ?? topics[0];
    return { template, topic };
  });
  const [templateId, setTemplateId] = useState(initial.template.id);
  const [topicId, setTopicId] = useState(initial.topic.id);
  const [hookId, setHookId] = useState(initial.template.hookId);
  const [ctaId, setCtaId] = useState(initial.template.ctaId);
  const [parts, setParts] = useState<string[]>(() => existing?.parts ?? compose({ template: initial.template, topic: initial.topic, profile, voice, industryLabel }));
  const [touched, setTouched] = useState(Boolean(existing && !existing.generated));
  const [title, setTitle] = useState(existing?.title ?? initial.template.title(initial.topic));
  const [date, setDate] = useState(() => existing?.date ?? (isISODate(params.get('date')) ? params.get('date')! : ''));
  const [time, setTime] = useState(existing?.time ?? PLATFORM_TIMES[platform]);
  const [status, setStatus] = useState<ItemStatus>(existing?.status ?? 'draft');
  const [panel, setPanel] = useState<Panel>('template');

  const topic = findTopic(topicId, customTopics) ?? topics[0];
  const template = getTemplate(templateId)!;
  const context = { topic, profile: completeProfile(profile), voice };
  const analysis = useMemo(() => analyze(parts, platform, voice), [parts, platform, voice]);
  const isThread = template.format === 'thread' || parts.length > 1;

  const rewrite = (next: { templateId?: string; topicId?: string; hookId?: string; ctaId?: string }) => {
    const t = getTemplate(next.templateId ?? templateId)!;
    const s = findTopic(next.topicId ?? topicId, customTopics) ?? topics[0];
    const h = next.hookId ?? (next.templateId ? t.hookId : hookId);
    const c = next.ctaId ?? (next.templateId ? t.ctaId : ctaId);
    const before = { templateId, topicId, hookId, ctaId, parts, title, touched };
    setTemplateId(t.id); setTopicId(s.id); setHookId(h); setCtaId(c);
    setParts(compose({ template: t, topic: s, hookId: h, ctaId: c, profile, voice, industryLabel }));
    if (title === template.title(topic) || !title.trim()) setTitle(t.title(s));
    setTouched(false);
    if (touched) {
      toast({
        message: 'Your edited text was replaced.',
        action: { label: 'Undo', run: () => { setTemplateId(before.templateId); setTopicId(before.topicId); setHookId(before.hookId); setCtaId(before.ctaId); setParts(before.parts); setTitle(before.title); setTouched(true); } },
      });
    }
  };

  const edit = (next: string[]) => { setParts(next); setTouched(true); };

  const save = () => {
    if (!parts.some((p) => p.trim())) return toast({ message: 'Write something before you save.' });
    const item: ContentItem = {
      id: existing?.id ?? newId(), platform, title: title.trim() || template.title(topic), parts: parts.filter((p) => p.trim()), templateId, pillarKind: template.kind, topicId,
      stage: template.stage, status, date: date || undefined, time: date ? time || PLATFORM_TIMES[platform] : undefined, updatedAt: '',
    };
    saveItem(item);
    toast({ message: date ? 'Saved and added to the calendar.' : 'Saved to your library.' });
    if (!existing) setParams({ item: item.id }, { replace: true });
  };

  const remove = () => {
    if (!existing) return;
    const before = workspace;
    removeItem(existing.id);
    toast({ message: 'Draft deleted.', action: { label: 'Undo', run: () => replace(before) } });
    navigate('/library');
  };

  const repurpose = () => {
    const text = parts.join('\n\n').replace(/(\s*#[\p{L}\p{N}]+)+\s*$/u, '');
    const item: ContentItem = { id: newId(), platform: 'x', title: `Thread: ${title}`, parts: splitIntoThread(text, X_LIMIT - 6), templateId: 'x-thread-playbook', pillarKind: template.kind, topicId, stage: template.stage, status: 'draft', updatedAt: '' };
    saveItem(item);
    toast({ message: 'Saved as a new X draft.' });
    navigate(itemLink(item));
  };

  if (missing) return <EmptyState title="This draft no longer exists">It may have been deleted. Pick another one from your library.</EmptyState>;

  return (
    <>
      <PageHeader
        title={platform === 'linkedin' ? 'LinkedIn studio' : 'X studio'}
        intro={platform === 'linkedin' ? 'Pick a structure, change the opening and the ending, then make it yours.' : 'Write single posts and threads that fit the limit and keep one idea per post.'}
        actions={<><CopyButton text={itemText({ parts })} label={isThread ? 'Copy thread' : 'Copy post'} /><Button variant="primary" onClick={save}><Save size={16} aria-hidden /> Save</Button></>}
      />
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[17.5rem_minmax(0,1fr)] xl:grid-cols-[17.5rem_minmax(0,1fr)_19rem]">
        <div className="space-y-5 lg:sticky lg:top-6 lg:max-h-[calc(100dvh-3rem)] lg:overflow-y-auto lg:p-1">
          <SelectField label="Topic" value={topicId} onChange={(e) => rewrite({ topicId: e.target.value })}>
            {!topics.some((t) => t.id === topicId) && <option value={topicId}>{topic.name}</option>}
            {topics.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </SelectField>
          <div>
            <div role="tablist" aria-label="Building blocks" className="mb-3 flex border-b border-line">
              {([['template', 'Template'], ['hook', 'Opening'], ['cta', 'Ending']] as [Panel, string][]).map(([id, label]) => (
                <button key={id} type="button" role="tab" id={`tab-${id}`} aria-controls="blocks" aria-selected={panel === id} tabIndex={panel === id ? 0 : -1}
                  onClick={() => setPanel(id)}
                  onKeyDown={(e) => {
                    const order: Panel[] = ['template', 'hook', 'cta'];
                    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? 2 : 0;
                    if (!step) return;
                    const next = order[(order.indexOf(id) + step) % 3];
                    setPanel(next);
                    document.getElementById(`tab-${next}`)?.focus();
                  }}
                  className={`-mb-px min-h-10 flex-1 border-b-2 text-sm ${panel === id ? 'border-accent font-semibold' : 'border-transparent text-muted hover:text-ink'}`}>{label}</button>
              ))}
            </div>
            <div role="tabpanel" id="blocks" aria-labelledby={`tab-${panel}`} className="max-h-80 space-y-1 overflow-y-auto p-0.5 lg:max-h-none">
              {panel === 'template' && categories.map((c) => {
                const group = templates.filter((t) => t.category === c);
                return group.length > 0 && (
                  <div key={c} className="pb-2">
                    <h2 className="px-3 py-1 text-[0.8125rem] text-muted">{c}</h2>
                    {group.map((t) => (
                      <button key={t.id} type="button" aria-pressed={t.id === templateId} className={option(t.id === templateId)} onClick={() => rewrite({ templateId: t.id })}>
                        <span className="block font-medium">{t.name}</span><span className="text-[0.8125rem] text-muted">{t.bestFor}</span>
                      </button>
                    ))}
                  </div>
                );
              })}
              {panel === 'hook' && (
                <>
                  <button type="button" aria-pressed={hookId === 'none'} className={option(hookId === 'none')} onClick={() => rewrite({ hookId: 'none' })}>No separate opening</button>
                  {hooks.map((h) => (
                    <button key={h.id} type="button" aria-pressed={h.id === hookId} className={option(h.id === hookId)} onClick={() => rewrite({ hookId: h.id })}>
                      <span className="block font-medium">{h.name}</span>
                      <span className="mt-0.5 block font-serif text-[0.9375rem] leading-snug"><Highlighted text={applyVoice(h.build(context), voice)} /></span>
                      <span className="mt-1 block text-[0.8125rem] text-muted">{h.why}</span>
                    </button>
                  ))}
                </>
              )}
              {panel === 'cta' && (Object.keys(intents) as (keyof typeof intents)[]).map((intent) => (
                <div key={intent} className="pb-2">
                  <h2 className="px-3 py-1 text-[0.8125rem] text-muted">{intents[intent]}</h2>
                  {ctas.filter((c) => c.intent === intent).map((c) => (
                    <button key={c.id} type="button" aria-pressed={c.id === ctaId} className={option(c.id === ctaId)} onClick={() => rewrite({ ctaId: c.id })}>
                      <span className="block font-medium">{c.name}</span>
                      {c.id !== 'none' && <span className="mt-0.5 block font-serif text-[0.9375rem] leading-snug"><Highlighted text={applyVoice(c.build(context), voice)} /></span>}
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="min-w-0 space-y-6">
          <div className="rounded-lg border border-line bg-surface">
            <div className="border-b border-line px-5 py-3">
              <label htmlFor={titleId} className="sr-only">Title</label>
              <input id={titleId} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Working title" className="w-full bg-transparent py-1 font-serif text-xl placeholder:text-muted" />
            </div>
            <ol className="divide-y divide-line">
              {parts.map((p, i) => {
                const n = platform === 'x' ? xLength(numberThread(parts)[i]) : p.length;
                const over = platform === 'x' && n > X_LIMIT;
                return (
                  <li key={i} className="px-5 pt-4 pb-2">
                    <textarea aria-label={isThread ? `Post ${i + 1} of ${parts.length}` : 'Post text'} value={p} onChange={(e) => edit(parts.map((q, j) => (j === i ? e.target.value : q)))}
                      className={`block w-full resize-none bg-transparent text-base leading-relaxed field-sizing-content ${isThread ? 'min-h-16' : platform === 'x' ? 'min-h-32' : 'min-h-96'}`} />
                    <div className="mt-1 flex min-h-10 items-center justify-between text-[0.8125rem] text-muted">
                      <span className={`tabular-nums ${over ? 'font-semibold text-bad' : ''}`}>{platform === 'x' ? `${n} / ${X_LIMIT}` : `${n} characters`}{over && ' · too long'}</span>
                      {isThread && (
                        <span className="flex">
                          <IconButton label={`Add a post after post ${i + 1}`} onClick={() => edit([...parts.slice(0, i + 1), '', ...parts.slice(i + 1)])}><Plus size={16} /></IconButton>
                          <IconButton label={`Remove post ${i + 1}`} disabled={parts.length === 1} onClick={() => edit(parts.filter((_, j) => j !== i))}><Trash2 size={16} /></IconButton>
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <TextField label="Publish date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            <TextField label="Time" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
            <SelectField label="Status" value={status} onChange={(e) => setStatus(e.target.value as ItemStatus)}>
              {Object.entries(statusLabel).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </SelectField>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => edit(parts.map((p) => applyVoice(p, voice)))}><Sparkles size={16} aria-hidden /> Apply brand voice</Button>
            {platform === 'linkedin' && <Button onClick={repurpose}><Repeat2 size={16} aria-hidden /> Turn into X thread</Button>}
            <CopyButton label="Copy as AI prompt" text={toPrompt({ parts, platform }, profile, voice)} />
            {existing && <Button variant="danger" onClick={remove}><Trash2 size={16} aria-hidden /> Delete</Button>}
          </div>
        </div>

        <div className="grid gap-8 md:grid-cols-2 lg:col-start-2 xl:col-start-auto xl:grid-cols-1">
          <section aria-labelledby="checks"><h2 id="checks" className="mb-2 font-serif text-xl">Checks</h2><CheckList analysis={analysis} /></section>
          <section aria-labelledby="preview"><h2 id="preview" className="mb-3 font-serif text-xl">Preview</h2>
            {platform === 'linkedin' ? <LinkedInPreview text={parts.join('\n\n')} company={profile.company} /> : <XPreview parts={parts} company={profile.company} />}
          </section>
        </div>
      </div>
    </>
  );
}
