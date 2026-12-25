import { Check, Download, Plus, Trash2, X } from 'lucide-react';
import { useId, useState } from 'react';
import { CopyButton } from '../components/content';
import { download } from '../components/download';
import { Button, IconButton, ListField, PageHeader, Section, SelectField, TextArea } from '../components/ui';
import { voiceToMarkdown } from '../engine/export';
import { slugify } from '../engine/text';
import type { BrandVoice, EmojiPolicy, Pronoun } from '../engine/types';
import { applyVoice, deriveGuidelines, lintVoice } from '../engine/voice';
import { useStore } from '../state/context';

function Slider({ label, low, high, value, onChange }: { label: string; low: string; high: string; value: number; onChange: (n: number) => void }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="text-sm font-medium">{label}</label>
      <input id={id} type="range" min={0} max={100} step={5} value={value} onChange={(e) => onChange(Number(e.target.value))} aria-valuetext={`${value} of 100, from ${low} to ${high}`} className="mt-2 block h-6 w-full" />
      <div aria-hidden="true" className="flex justify-between text-[0.8125rem] text-muted"><span>{low}</span><span>{high}</span></div>
    </div>
  );
}

export function VoicePage() {
  const { workspace, update } = useStore();
  const { voice, profile } = workspace;
  const company = profile.company || 'Your company';
  const [sample, setSample] = useState("We're thrilled to announce a game-changer! Our cutting-edge platform lets users leverage their data to maybe reduce churn.");
  const set = <K extends keyof BrandVoice>(key: K, value: BrandVoice[K]) => update((w) => ({ ...w, voice: { ...w.voice, [key]: value } }));
  const guide = deriveGuidelines(voice);
  const issues = lintVoice(sample, voice);
  const fixed = applyVoice(sample, voice);
  const markdown = voiceToMarkdown(company, voice);

  return (
    <>
      <PageHeader title="Brand voice" intro="Set the rules once. New drafts follow them, and every draft you edit is checked against them."
        actions={<><CopyButton text={markdown} label="Copy guide" /><Button onClick={() => download(`${slugify(company)}-voice.md`, markdown, 'text/markdown')}><Download size={16} aria-hidden /> Markdown</Button></>} />
      <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-2">
        <div className="space-y-10">
          <Section title="Personality">
            <ListField label="We are…" hint="Three to five traits, separated by commas." value={voice.traits} onChange={(v) => set('traits', v)} placeholder="Calm, Precise, Generous" />
          </Section>
          <Section title="Tone">
            <div className="space-y-6 pt-1">
              <Slider label="Formality" low="Conversational" high="Formal" value={voice.formality} onChange={(v) => set('formality', v)} />
              <Slider label="Energy" low="Calm" high="Enthusiastic" value={voice.energy} onChange={(v) => set('energy', v)} />
              <Slider label="Directness" low="Exploratory" high="Direct" value={voice.directness} onChange={(v) => set('directness', v)} />
              <div className="grid gap-4 sm:grid-cols-3">
                <SelectField label="Speaks as" value={voice.pronoun} onChange={(e) => set('pronoun', e.target.value as Pronoun)}><option value="we">We (company)</option><option value="I">I (person)</option></SelectField>
                <SelectField label="Emoji" value={voice.emoji} onChange={(e) => set('emoji', e.target.value as EmojiPolicy)}><option value="none">Never</option><option value="light">A few</option><option value="free">Often</option></SelectField>
                <SelectField label="Hashtags" value={voice.maxHashtags} onChange={(e) => set('maxHashtags', Number(e.target.value))}>{[...new Set([0, 1, 2, 3, 4, 5, voice.maxHashtags])].map((n) => <option key={n} value={n}>{n === 0 ? 'None' : `Up to ${n}`}</option>)}</SelectField>
              </div>
            </div>
          </Section>
          <Section title="Vocabulary" aside={<Button variant="quiet" onClick={() => set('vocabulary', [...voice.vocabulary, { avoid: '', use: '' }])}><Plus size={16} aria-hidden /> Add pair</Button>}>
            <div className="space-y-2">
              {voice.vocabulary.length > 0 && <div aria-hidden="true" className="grid grid-cols-[1fr_1fr_2.5rem] gap-2 text-sm font-medium"><span>Instead of</span><span>Say</span></div>}
              {voice.vocabulary.map((v, i) => {
                const change = (patch: Partial<typeof v>) => set('vocabulary', voice.vocabulary.map((q, j) => (j === i ? { ...q, ...patch } : q)));
                const box = 'h-10 min-w-0 rounded-md border border-field/70 bg-surface px-3 text-base sm:text-sm';
                return (
                  <div key={i} className="grid grid-cols-[1fr_1fr_2.5rem] gap-2">
                    <input aria-label={`Word to avoid, pair ${i + 1}`} value={v.avoid} onChange={(e) => change({ avoid: e.target.value })} className={box} />
                    <input aria-label={`Word to use, pair ${i + 1}`} value={v.use} onChange={(e) => change({ use: e.target.value })} className={box} />
                    <IconButton label={`Remove pair ${i + 1}`} onClick={() => set('vocabulary', voice.vocabulary.filter((_, j) => j !== i))}><Trash2 size={16} /></IconButton>
                  </div>
                );
              })}
            </div>
            <div className="mt-5"><ListField label="Never use" hint="Words with no replacement, separated by commas." value={voice.banned} onChange={(v) => set('banned', v)} /></div>
          </Section>
          <Section title="Principles">
            <TextArea label="What you stand for in writing" hint="One per line." className="min-h-28" value={voice.principles.join('\n')} onChange={(e) => set('principles', e.target.value.split('\n'))} onBlur={() => set('principles', voice.principles.map((p) => p.trim()).filter(Boolean))} />
          </Section>
        </div>

        <div className="space-y-10 lg:sticky lg:top-8">
          <section className="rounded-lg bg-surface p-6 sm:p-8" aria-label="Voice guide">
            <p className="font-serif text-[1.75rem] leading-tight">{company} is {voice.traits.length ? voice.traits.map((t) => t.toLowerCase()).join(', ').replace(/, ([^,]*)$/, ' and $1') : '…'}.</p>
            <div className="mt-6 grid gap-6 sm:grid-cols-2">
              {([['Do', guide.do, Check, 'text-good'], ['Do not', guide.dont, X, 'text-bad']] as const).map(([title, rules, Icon, color]) => (
                <div key={title}><h3 className="mb-2 font-semibold">{title}</h3><ul className="space-y-2.5 text-sm">{rules.map((r) => <li key={r} className="flex gap-2"><Icon size={16} className={`mt-0.5 shrink-0 ${color}`} aria-hidden />{r}</li>)}</ul></div>
              ))}
            </div>
          </section>
          <Section title="Test a text">
            <TextArea label="Paste anything you have written" className="min-h-28" value={sample} onChange={(e) => setSample(e.target.value)} />
            <ul className="mt-4 space-y-1.5 text-sm" aria-live="polite">
              {!sample.trim() ? null : issues.length === 0 ? <li className="flex gap-2 text-good"><Check size={16} className="mt-0.5" aria-hidden /> Matches your voice.</li>
                : issues.map((i) => <li key={i.id} className="flex gap-2"><X size={16} className="mt-0.5 shrink-0 text-bad" aria-hidden />{i.message}</li>)}
            </ul>
            {fixed !== sample && (
              <div className="mt-5 border-l-4 border-marker py-1 pl-4">
                <p className="text-[0.8125rem] text-muted">With the automatic fixes</p>
                <p className="mt-1 whitespace-pre-wrap">{fixed}</p>
                <Button className="mt-3" onClick={() => setSample(fixed)}>Use this version</Button>
              </div>
            )}
          </Section>
        </div>
      </div>
    </>
  );
}
