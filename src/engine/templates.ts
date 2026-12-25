import { completeProfile } from './profile';
import { cap, lower, sentence, toHashtag } from './text';
import type { BrandVoice, CompanyProfile, PillarKind, Platform, Stage, Topic } from './types';
import { applyVoice } from './voice';

export interface TemplateContext {
  profile: CompanyProfile;
  voice: BrandVoice;
  topic: Topic;
}

/** Pronoun forms, so one template works for a company page and for a founder. */
export const pronouns = (voice: BrandVoice) =>
  voice.pronoun === 'I'
    ? { we: 'I', us: 'me', our: 'my', followUs: 'Follow me' }
    : { we: 'we', us: 'us', our: 'our', followUs: 'Follow us' };

/* ---------------------------------- Hooks --------------------------------- */

export interface Hook {
  id: string;
  name: string;
  why: string;
  build: (c: TemplateContext) => string;
}

export const hooks: Hook[] = [
  { id: 'problem', name: 'Name the problem', why: 'Readers stop when they recognise their own week.', build: ({ topic: t }) => sentence(t.problem) },
  { id: 'cost', name: 'Hidden cost', why: 'Shows why a familiar problem deserves attention now.', build: ({ topic: t }) => `The hidden cost of ignoring ${t.phrase}: ${t.cost}.` },
  { id: 'myth', name: 'Quote the myth', why: 'A belief in quotation marks invites people to pick a side.', build: ({ topic: t }) => `“${sentence(t.myth)}”\n\nIt sounds right. It usually is not.` },
  { id: 'truth', name: 'Say it plainly', why: 'A clear claim with no build-up. Works well for experts.', build: ({ topic: t }) => sentence(t.truth) },
  { id: 'question', name: 'Ask a real question', why: 'Best when you want replies rather than reach.', build: ({ topic: t }) => t.question },
  { id: 'steps', name: 'Promise the steps', why: 'Tells the reader exactly what they will get.', build: ({ topic: t }) => `${cap(t.phrase)}, in ${t.steps.length} steps:` },
  { id: 'metric', name: 'One number', why: 'Specific and useful to people who own a target.', build: ({ topic: t }) => `If you track one number for ${t.phrase}, make it ${t.metric}.` },
  { id: 'admission', name: 'Admit a mistake', why: 'Honesty earns attention that advice does not.', build: ({ topic: t, voice }) => `${cap(pronouns(voice).we)} had the wrong idea about ${t.phrase}.` },
  { id: 'callout', name: 'Call out the reader', why: 'Filters for the people you want to reach.', build: ({ topic: t, profile }) => `A note for ${profile.audienceRole}: ${t.truth}.` },
  { id: 'client', name: 'Open on a client', why: 'Puts the reader in a scene. Only for real cases.', build: ({ topic: t, voice }) => `[Type of client] came to ${pronouns(voice).us} with a familiar problem: ${t.problem}.` },
];

/* ----------------------------------- CTAs --------------------------------- */

export type CtaIntent = 'conversation' | 'reach' | 'lead';

export interface Cta {
  id: string;
  name: string;
  intent: CtaIntent;
  build: (c: TemplateContext) => string;
}

export const ctaKeyword = (topic: Topic): string => topic.name.split(/[^\p{L}\p{N}]+/u)[0].toUpperCase();

export const ctas: Cta[] = [
  { id: 'none', name: 'No call to action', intent: 'conversation', build: () => '' },
  { id: 'question', name: 'Ask for experience', intent: 'conversation', build: ({ topic: t }) => t.question },
  { id: 'add', name: 'Ask what is missing', intent: 'conversation', build: () => 'What would you add?' },
  { id: 'save', name: 'Save for later', intent: 'reach', build: ({ topic: t }) => `Save this for the next time ${t.phrase} comes up.` },
  { id: 'share', name: 'Pass it on', intent: 'reach', build: () => 'Know someone dealing with this? Pass it on.' },
  { id: 'follow', name: 'Follow for more', intent: 'reach', build: ({ topic: t, voice }) => `${pronouns(voice).followUs} for more practical notes on ${t.phrase}.` },
  { id: 'keyword', name: 'Comment a keyword', intent: 'lead', build: ({ topic: t, voice }) => `Comment “${ctaKeyword(t)}” and ${pronouns(voice).we} will send you the checklist.` },
  { id: 'message', name: 'Start a conversation', intent: 'lead', build: ({ voice }) => `If this sounds familiar, send ${pronouns(voice).us} a message and tell ${pronouns(voice).us} where you are stuck.` },
  { id: 'visit', name: 'Visit your site', intent: 'lead', build: ({ profile }) => `This is the problem ${profile.company} works on every day. Details: [link]` },
  { id: 'call', name: 'Book a call', intent: 'lead', build: () => 'Want a second pair of eyes on it? Book a short call: [booking link]' },
];

/* -------------------------------- Templates ------------------------------- */

export type TemplateCategory = 'Educational' | 'Storytelling' | 'Opinion' | 'Proof' | 'Lead generation';

export interface Template {
  id: string;
  platform: Platform;
  format: 'post' | 'thread';
  name: string;
  category: TemplateCategory;
  kind: PillarKind;
  stage: Stage;
  bestFor: string;
  structure: string[];
  hookId: string;
  ctaId: string;
  title: (t: Topic) => string;
  /** Paragraphs of a post, or the middle posts of a thread. */
  body: (c: TemplateContext) => string[];
}

const numbered = (steps: string[]) => steps.map((s, i) => `${i + 1}. ${s}`).join('\n');
const SCORING = 'All or nearly all: you are in good shape.\nAbout half: pick the next empty box.\nNone or one: start at the top this week.';
const arrows = (steps: string[]) => steps.map((s) => `→ ${s}`).join('\n');

const linkedin: Template[] = [
  {
    id: 'li-playbook', platform: 'linkedin', format: 'post', name: 'Step-by-step playbook', category: 'Educational', kind: 'playbook', stage: 'consideration',
    bestFor: 'Showing how you work', structure: ['Hook', 'Core insight', 'Numbered steps', 'Number to watch', 'Call to action'], hookId: 'steps', ctaId: 'save',
    title: (t) => `Playbook: ${t.phrase}`,
    body: ({ topic: t }) => [numbered(t.steps), `Why this order works: ${t.truth}.`, `The number to watch is ${t.metric}, because ${t.metricWhy}.`],
  },
  {
    id: 'li-weeks', platform: 'linkedin', format: 'post', name: 'One change a week', category: 'Educational', kind: 'playbook', stage: 'awareness',
    bestFor: 'Readers with little time', structure: ['Problem', 'Weekly plan', 'One rule', 'Number to watch', 'Call to action'], hookId: 'problem', ctaId: 'add',
    title: (t) => `A ${t.steps.length}-week plan for ${t.phrase}`,
    body: ({ topic: t }) => ['You can work on this without a big project. One change a week is enough:', t.steps.map((s, i) => `Week ${i + 1}: ${s}`).join('\n'), 'One rule: do not start the next change until the last one has become a habit.', `Write down ${t.metric} before you begin, so you can see what moved.`],
  },
  {
    id: 'li-metric', platform: 'linkedin', format: 'post', name: 'Metric explained', category: 'Educational', kind: 'education', stage: 'awareness',
    bestFor: 'Readers who own a target', structure: ['One number', 'Why it matters', 'How to start measuring', 'Common trap', 'Call to action'], hookId: 'metric', ctaId: 'question',
    title: (t) => `The one number for ${t.phrase}`,
    body: ({ topic: t }) => [
      `The reason: ${t.metricWhy}.`,
      'You do not need a new tool to start:',
      arrows(['Write down today\'s figure, even if it is a rough one', 'Check it on the same day every week', 'Note what changed when it moves']),
      `The trap is reaching for the usual fix. People assume that ${t.myth}. In practice, ${t.truth}.`,
    ],
  },
  {
    id: 'li-pas', platform: 'linkedin', format: 'post', name: 'Problem, cost, fix', category: 'Educational', kind: 'education', stage: 'awareness',
    bestFor: 'Making a hidden problem visible', structure: ['Problem', 'What it costs', 'What works instead', 'First step', 'Call to action'], hookId: 'problem', ctaId: 'share',
    title: (t) => `Why ${t.phrase} goes wrong`,
    body: ({ topic: t }) => [`It looks harmless at first. Then ${t.cost}.`, `The usual advice is that ${t.myth}.`, `What works better is simpler: ${t.truth}.`, `Start small this week:\n${arrows(t.steps.slice(0, 2))}`],
  },
  {
    id: 'li-myth', platform: 'linkedin', format: 'post', name: 'Myth and reality', category: 'Opinion', kind: 'opinion', stage: 'awareness',
    bestFor: 'Taking a position', structure: ['Quote the myth', 'State the reality', 'Why the myth survives', 'What to do instead', 'Call to action'], hookId: 'myth', ctaId: 'question',
    title: (t) => `Myth: ${t.myth}`,
    body: ({ topic: t }) => [`What holds up in practice: ${t.truth}.`, 'The myth survives because it is easy to act on. The real fix is quieter and starts here:', arrows(t.steps.slice(0, 3)), `You will see the difference in ${t.metric}.`],
  },
  {
    id: 'li-discussion', platform: 'linkedin', format: 'post', name: 'Discussion starter', category: 'Opinion', kind: 'opinion', stage: 'awareness',
    bestFor: 'Getting replies from peers', structure: ['Real question', 'Why you ask', 'Your own answer', 'Invitation'], hookId: 'question', ctaId: 'none',
    title: (t) => t.question,
    body: ({ topic: t, voice }) => {
      const p = pronouns(voice);
      return [`${cap(p.we)} ask because the same thing keeps coming up: ${t.problem}.`, `${cap(p.our)} view: ${t.truth}.`, '[Add one short example from your own work.]', 'Where do you disagree?'];
    },
  },
  {
    id: 'li-mistake', platform: 'linkedin', format: 'post', name: 'Lesson from a mistake', category: 'Storytelling', kind: 'story', stage: 'awareness',
    bestFor: 'Founders and personal profiles', structure: ['Admission', 'What happened', 'The turning point', 'The lesson', 'What you do now', 'Call to action'], hookId: 'admission', ctaId: 'question',
    title: (t) => `What we got wrong about ${t.phrase}`,
    body: ({ topic: t, voice }) => {
      const p = pronouns(voice);
      return [`The signs were there: ${t.problem}.`, '[Describe the moment you noticed. Who said what?]', `At the time, ${p.we} believed that ${t.myth}.`, `The lesson: ${t.truth}.`, `If ${p.we} started again tomorrow, the first step would be this:\n${arrows(t.steps.slice(0, 1))}`];
    },
  },
  {
    id: 'li-behind', platform: 'linkedin', format: 'post', name: 'Behind the work', category: 'Storytelling', kind: 'story', stage: 'consideration',
    bestFor: 'Showing the people and the process', structure: ['What you are working on', 'Why it matters to buyers', 'What you tried', 'What surprised you', 'Call to action'], hookId: 'truth', ctaId: 'follow',
    title: (t) => `Behind the work: ${t.phrase}`,
    body: ({ topic: t, profile, voice }) => {
      const p = pronouns(voice);
      return [`That idea is behind something ${p.we} worked on this week at ${profile.company}: [what you worked on].`, `It started with a comment from a customer: [what they said, with their permission].`, `What ${p.we} tried first:\n${arrows(t.steps.slice(0, 1))}`, `What surprised ${p.us}: [one honest observation].`];
    },
  },
  {
    id: 'li-bridge', platform: 'linkedin', format: 'post', name: 'Before, after, bridge', category: 'Storytelling', kind: 'proof', stage: 'consideration',
    bestFor: 'Showing change without a full case study', structure: ['Before', 'After', 'The bridge', 'Number that moved', 'Call to action'], hookId: 'client', ctaId: 'message',
    title: (t) => `Before and after: ${t.phrase}`,
    body: ({ topic: t }) => [`Before: ${t.cost}.`, 'After: [what a normal week looks like for them now].', `The bridge was a handful of habits:\n${arrows(t.steps.slice(0, 3))}`, `The first thing to move was ${t.metric}: [before] to [after].`],
  },
  {
    id: 'li-case', platform: 'linkedin', format: 'post', name: 'Client case study', category: 'Proof', kind: 'proof', stage: 'decision',
    bestFor: 'Buyers comparing options', structure: ['Client and problem', 'What it cost', 'What you changed', 'Result with a number', 'Honest reflection', 'Call to action'], hookId: 'client', ctaId: 'call',
    title: (t) => `Case study: ${t.phrase}`,
    body: ({ topic: t, voice }) => {
      const p = pronouns(voice);
      return [`What it was costing them: ${t.cost}.`, `What ${p.we} changed together:\n${numbered(t.steps.slice(0, 3))}`, `The result: ${t.metric} went from [before] to [after] in [time period].`, `What ${p.we} would do differently: [one honest sentence].`];
    },
  },
  {
    id: 'li-checklist', platform: 'linkedin', format: 'post', name: 'Self-assessment checklist', category: 'Lead generation', kind: 'offer', stage: 'consideration',
    bestFor: 'Letting prospects find their own gap', structure: ['Problem', 'Checklist', 'Scoring', 'Offer the full version'], hookId: 'problem', ctaId: 'keyword',
    title: (t) => `Checklist: ${t.phrase}`,
    body: ({ topic: t }) => [`A quick self-check on ${t.phrase}. Count the ones you already do:`, t.steps.map((s) => `☐ ${s}`).join('\n'), SCORING],
  },
  {
    id: 'li-magnet', platform: 'linkedin', format: 'post', name: 'Resource offer', category: 'Lead generation', kind: 'offer', stage: 'consideration',
    bestFor: 'Promoting a guide, template or checklist', structure: ['Problem', 'What you made', 'What is inside', 'Who it is for and not for', 'Keyword to comment'], hookId: 'cost', ctaId: 'keyword',
    title: (t) => `Free resource: ${t.phrase}`,
    body: ({ topic: t, profile, voice }) => [`${cap(pronouns(voice).we)} made a one-page checklist for ${profile.audienceRole} who want to fix this.`, `Inside:\n${arrows(t.steps.slice(0, 3))}`, `It is for you if ${t.problem}.`, 'It is not for you if [who should skip it].'],
  },
  {
    id: 'li-buyer', platform: 'linkedin', format: 'post', name: 'Buyer\'s questions', category: 'Lead generation', kind: 'offer', stage: 'decision',
    bestFor: 'People choosing between vendors', structure: ['Say it plainly', 'Three questions', 'Honest advice', 'Call to action'], hookId: 'truth', ctaId: 'visit',
    title: (t) => `Before you buy help with ${t.phrase}`,
    body: ({ topic: t, profile }) => [`So before you pay anyone for ${profile.offer}, ask three questions:`, numbered([`Will this change ${t.metric}, or only report on it?`, `Who on our team will own ${t.phrase} after the first month?`, 'What will we stop doing once this is in place?']), 'If a vendor cannot answer the first one, keep looking. That includes us.'],
  },
];

const x: Template[] = [
  {
    id: 'x-oneliner', platform: 'x', format: 'post', name: 'Plain statement', category: 'Educational', kind: 'education', stage: 'awareness',
    bestFor: 'A daily point of view', structure: ['Claim', 'First step'], hookId: 'truth', ctaId: 'none',
    title: (t) => `In one line: ${t.phrase}`,
    body: ({ topic: t }) => [`Where to start: ${lower(t.steps[0])}.`],
  },
  {
    id: 'x-metric', platform: 'x', format: 'post', name: 'Metric in two lines', category: 'Educational', kind: 'education', stage: 'awareness',
    bestFor: 'Being specific quickly', structure: ['One number', 'Why it matters'], hookId: 'metric', ctaId: 'none',
    title: (t) => `Metric: ${t.metric}`,
    body: ({ topic: t }) => [sentence(t.metricWhy)],
  },
  {
    id: 'x-myth', platform: 'x', format: 'post', name: 'Myth and fact', category: 'Opinion', kind: 'opinion', stage: 'awareness',
    bestFor: 'Starting a debate', structure: ['Myth', 'Fact'], hookId: 'none', ctaId: 'none',
    title: (t) => `Myth: ${t.myth}`,
    body: ({ topic: t }) => [`Myth: ${t.myth}.`, `Fact: ${t.truth}.`],
  },
  {
    id: 'x-question', platform: 'x', format: 'post', name: 'Open question', category: 'Opinion', kind: 'opinion', stage: 'awareness',
    bestFor: 'Replies and research', structure: ['Question', 'Your own answer'], hookId: 'question', ctaId: 'none',
    title: (t) => t.question,
    body: ({ topic: t, voice }) => [`${cap(pronouns(voice).our)} view: ${t.truth}.`],
  },
  {
    id: 'x-list', platform: 'x', format: 'post', name: 'Three-step list', category: 'Educational', kind: 'playbook', stage: 'consideration',
    bestFor: 'Bookmarks', structure: ['Topic', 'Three steps'], hookId: 'none', ctaId: 'none',
    title: (t) => `Three steps: ${t.phrase}`,
    body: ({ topic: t }) => [`${cap(t.phrase)}, the short version:`, numbered(t.steps.slice(0, 3))],
  },
  {
    id: 'x-build', platform: 'x', format: 'post', name: 'Work in progress', category: 'Storytelling', kind: 'story', stage: 'consideration',
    bestFor: 'Building in public', structure: ['What you did', 'What you learned'], hookId: 'none', ctaId: 'none',
    title: (t) => `Work in progress: ${t.phrase}`,
    body: ({ topic: t }) => [`Working on ${t.phrase} this week.`, 'Tried: [what you tried]', 'Learned: [what happened]', 'Next: [what you will change]'],
  },
  {
    id: 'x-proof', platform: 'x', format: 'post', name: 'Result in brief', category: 'Proof', kind: 'proof', stage: 'decision',
    bestFor: 'Sharing a win without bragging', structure: ['Metric change', 'What caused it'], hookId: 'none', ctaId: 'none',
    title: (t) => `Result: ${t.metric}`,
    body: ({ topic: t }) => [`${cap(t.metric)}: from [before] to [after].`, 'What made the difference was one change: [the change, in a few words].'],
  },
  {
    id: 'x-buyer', platform: 'x', format: 'post', name: 'Buyer\'s question', category: 'Lead generation', kind: 'offer', stage: 'decision',
    bestFor: 'People comparing vendors', structure: ['Question to ask', 'What a good answer sounds like'], hookId: 'none', ctaId: 'none',
    title: (t) => `Ask your vendor about ${t.metric}`,
    body: ({ topic: t }) => [`Buying help with ${t.phrase}? Ask one question first:`, `“Will this change ${t.metric}, or only report on it?”`, 'A good vendor will not need long to answer.'],
  },
  {
    id: 'x-thread-playbook', platform: 'x', format: 'thread', name: 'Playbook thread', category: 'Educational', kind: 'playbook', stage: 'consideration',
    bestFor: 'Teaching a full process', structure: ['Promise', 'Core insight', 'One step per post', 'Metric', 'Call to action'], hookId: 'steps', ctaId: 'save',
    title: (t) => `Thread: ${t.phrase} step by step`,
    body: ({ topic: t }) => [`First, the idea behind it: ${t.truth}.`, ...t.steps.map((s, i) => `Step ${i + 1}: ${sentence(s)}`), `How to know it works: watch ${t.metric}.\n\n${sentence(t.metricWhy)}`],
  },
  {
    id: 'x-thread-myth', platform: 'x', format: 'thread', name: 'Myth-busting thread', category: 'Opinion', kind: 'opinion', stage: 'awareness',
    bestFor: 'A longer argument', structure: ['Myth', 'What people see', 'What is going on', 'What to do', 'Call to action'], hookId: 'myth', ctaId: 'question',
    title: (t) => `Thread: the myth about ${t.phrase}`,
    body: ({ topic: t }) => [`What people see: ${t.problem}.`, `What it leads to: ${t.cost}.`, `What is going on underneath: ${t.truth}.`, `So start here instead:\n\n${numbered(t.steps.slice(0, 2))}`],
  },
  {
    id: 'x-thread-mistake', platform: 'x', format: 'thread', name: 'Mistake thread', category: 'Storytelling', kind: 'story', stage: 'awareness',
    bestFor: 'Founders telling a true story', structure: ['Admission', 'The signs', 'The moment', 'The lesson', 'What you do now', 'Call to action'], hookId: 'admission', ctaId: 'question',
    title: (t) => `Thread: a mistake about ${t.phrase}`,
    body: ({ topic: t, voice }) => [`The signs were there: ${t.problem}.`, '[Describe the moment you noticed. Who said what?]', `What ${pronouns(voice).we} believed: ${t.myth}.`, `What turned out to be true: ${t.truth}.`, `The first thing to do differently: ${lower(t.steps[0])}.`],
  },
  {
    id: 'x-thread-case', platform: 'x', format: 'thread', name: 'Case study thread', category: 'Proof', kind: 'proof', stage: 'decision',
    bestFor: 'Showing evidence in detail', structure: ['Client and problem', 'Cost', 'Changes', 'Result', 'Reflection', 'Call to action'], hookId: 'client', ctaId: 'message',
    title: (t) => `Thread: case study on ${t.phrase}`,
    body: ({ topic: t, voice }) => [`What it was costing them: ${t.cost}.`, ...t.steps.slice(0, 3).map((s, i) => `Change ${i + 1}: ${sentence(s)}`), `The result: ${t.metric} went from [before] to [after] in [time period].`, `What ${pronouns(voice).we} would do differently: [one honest sentence].`],
  },
  {
    id: 'x-thread-checklist', platform: 'x', format: 'thread', name: 'Checklist thread', category: 'Lead generation', kind: 'offer', stage: 'consideration',
    bestFor: 'Offering a resource', structure: ['Problem', 'Checklist', 'Scoring', 'Offer'], hookId: 'problem', ctaId: 'message',
    title: (t) => `Thread: a self-check on ${t.phrase}`,
    body: ({ topic: t }) => [`A quick self-check on ${t.phrase}. Count the ones you already do.`, ...t.steps.map((s) => `☐ ${s}`), SCORING],
  },
];

export const templates: Template[] = [...linkedin, ...x];
export const templatesFor = (platform: Platform): Template[] => templates.filter((t) => t.platform === platform);
export const getTemplate = (id: string): Template | undefined => templates.find((t) => t.id === id);

export interface ComposeOptions extends TemplateContext {
  template: Template;
  /** Hook id, or "none". Defaults to the template's own hook. */
  hookId?: string;
  /** CTA id, or "none". Defaults to the template's own call to action. */
  ctaId?: string;
  /** Extra hashtag source, usually the industry label. */
  industryLabel?: string;
}

/** Builds a complete draft: hook, body and call to action, written in the brand voice. */
export const compose = ({ template, hookId, ctaId, industryLabel, ...rest }: ComposeOptions): string[] => {
  const context = { ...rest, profile: completeProfile(rest.profile) };
  const hook = hooks.find((h) => h.id === (hookId ?? template.hookId))?.build(context) ?? '';
  const cta = ctas.find((c) => c.id === (ctaId ?? template.ctaId))?.build(context) ?? '';
  const body = template.body(context);
  const voiced = (s: string) => applyVoice(s, context.voice);
  if (template.format === 'thread') return [hook, ...body, cta].filter(Boolean).map(voiced);
  const paragraphs = [hook, ...body, cta].filter(Boolean).map(voiced);
  if (template.platform === 'linkedin' && context.voice.maxHashtags > 0) {
    const tags = [context.topic.name, industryLabel].filter((s): s is string => Boolean(s)).map(toHashtag);
    paragraphs.push([...new Set(tags)].slice(0, context.voice.maxHashtags).join(' '));
  }
  return [paragraphs.join('\n\n')];
};
