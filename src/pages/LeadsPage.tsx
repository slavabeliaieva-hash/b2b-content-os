import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CopyButton, Highlighted, PlatformMark } from '../components/content';
import { buttonClass, PageHeader, Section, SelectField } from '../components/ui';
import { followUps, leadAngles, leadMagnets, qualifyingQuestions, stageInfo } from '../engine/leads';
import { completeProfile } from '../engine/profile';
import type { Stage } from '../engine/types';
import { useStore } from '../state/context';
import { newLink } from './links';

export function LeadsPage() {
  const { workspace, topics } = useStore();
  const [topicId, setTopicId] = useState(topics[0].id);
  const [magnetId, setMagnetId] = useState('checklist');
  const topic = topics.find((t) => t.id === topicId) ?? topics[0];
  const profile = completeProfile(workspace.profile);
  const angles = leadAngles(profile, topic);
  const magnets = leadMagnets(profile, topic);
  const magnet = magnets.find((m) => m.id === magnetId) ?? magnets[0];
  const messages = followUps(profile, workspace.voice, topic);
  const magnetText = `# ${magnet.title}\n\n${magnet.promise}\n\n${magnet.outline.map((o, i) => `${i + 1}. ${o}`).join('\n')}\n`;

  return (
    <>
      <PageHeader title="Lead generation" intro="Move from useful posts to qualified conversations: an angle for each stage, a resource worth asking for, and a message to follow up with."
        actions={<div className="w-64 max-w-full"><SelectField label="Topic" value={topic.id} onChange={(e) => setTopicId(e.target.value)}>{topics.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</SelectField></div>} />

      <div className="grid gap-x-8 gap-y-10 lg:grid-cols-3">
        {(Object.keys(stageInfo) as Stage[]).map((stage) => (
          <section key={stage} aria-labelledby={`stage-${stage}`}>
            <div className="border-t-2 border-ink pt-3">
              <h2 id={`stage-${stage}`} className="font-serif text-2xl">{stageInfo[stage].label}</h2>
              <p className="mt-1 text-sm text-muted">{stageInfo[stage].reader}. Your aim: {stageInfo[stage].aim.charAt(0).toLowerCase() + stageInfo[stage].aim.slice(1)}.</p>
            </div>
            <ul className="divide-y divide-line">
              {angles.filter((a) => a.stage === stage).map((a) => (
                <li key={a.id} className="py-5">
                  <h3 className="font-semibold text-pretty"><Highlighted text={a.title} /></h3>
                  <p className="mt-1.5 text-sm text-muted">{a.signal}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Link to={newLink('linkedin', { template: a.linkedinTemplate, topic: topic.id })} className={buttonClass()}><PlatformMark platform="linkedin" /> Write post</Link>
                    <Link to={newLink('x', { template: a.xTemplate, topic: topic.id })} className={buttonClass()}><PlatformMark platform="x" /> {a.xTemplate.includes('thread') ? 'Write thread' : 'Write post'}</Link>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <Section title="A resource worth asking for" className="mt-14">
        <div className="grid gap-8 pt-2 lg:grid-cols-[16rem_minmax(0,1fr)]">
          <div className="flex flex-wrap gap-1 lg:flex-col" role="group" aria-label="Resource format">
            {magnets.map((m) => <button key={m.id} type="button" aria-pressed={m.id === magnet.id} onClick={() => setMagnetId(m.id)} className={`min-h-10 rounded-md px-3 py-2 text-left text-sm ${m.id === magnet.id ? 'bg-surface font-semibold shadow-xs' : 'text-muted hover:bg-raised'}`}>{m.format}</button>)}
          </div>
          <div className="rounded-lg bg-surface p-6 sm:p-8">
            <h3 className="font-serif text-[1.75rem] leading-tight"><Highlighted text={magnet.title} /></h3>
            <p className="mt-2 text-muted">{magnet.promise}</p>
            <ol className="mt-5 list-decimal space-y-2 pl-5 marker:text-muted">{magnet.outline.map((o) => <li key={o} className="pl-1">{o}</li>)}</ol>
            <div className="mt-7 flex flex-wrap gap-2">
              <CopyButton text={magnetText} label="Copy outline" />
              <Link to={newLink('linkedin', { template: 'li-magnet', topic: topic.id })} className={buttonClass('primary')}>Write the promotion post</Link>
            </div>
          </div>
        </div>
      </Section>

      <div className="mt-14 grid gap-12 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Section title="Follow-up messages">
          <ul className="divide-y divide-line">
            {messages.map((m) => (
              <li key={m.id} className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 py-5 sm:flex-nowrap"><div><h3 className="font-semibold">{m.trigger}</h3><p className="mt-1.5 text-sm leading-relaxed"><Highlighted text={m.message} /></p></div><CopyButton text={m.message} /></li>
            ))}
          </ul>
        </Section>
        <Section title="Questions that qualify">
          <ol className="list-decimal space-y-3 pt-2 pl-5 marker:text-muted">{qualifyingQuestions(topic).map((q) => <li key={q} className="pl-1">{q}</li>)}</ol>
          <p className="mt-5 text-sm text-muted">Two clear answers usually tell you whether a call is worth both people’s time.</p>
        </Section>
      </div>
    </>
  );
}
