export type Platform = 'linkedin' | 'x';
export type Stage = 'awareness' | 'consideration' | 'decision';
export type GoalId = 'leads' | 'authority' | 'launch' | 'community' | 'retention';
export type PositioningId = 'specialist' | 'challenger' | 'premium' | 'accessible';
export type PillarKind = 'education' | 'opinion' | 'proof' | 'playbook' | 'story' | 'offer';

/**
 * One subject you can write about. Every template is built from these fields,
 * so they follow a strict grammar contract:
 *
 * - `phrase`, `metric` are noun phrases that work mid-sentence ("customer onboarding").
 * - `problem`, `cost`, `myth`, `truth`, `metricWhy` are clauses: lowercase start, no full stop.
 * - `steps` are imperative clauses with a capital letter and no full stop.
 * - `question` is a complete question.
 */
export interface Topic {
  id: string;
  name: string;
  phrase: string;
  problem: string;
  cost: string;
  myth: string;
  truth: string;
  steps: string[];
  metric: string;
  metricWhy: string;
  question: string;
  custom?: boolean;
}

export interface Industry {
  id: string;
  label: string;
  /** Default values used when someone picks the industry in the strategy form. */
  defaults: { offer: string; role: string; company: string };
  topics: Topic[];
}

export interface CompanyProfile {
  company: string;
  industryId: string;
  /** Noun phrase: "onboarding analytics software". */
  offer: string;
  /** Plural role: "heads of customer success". */
  audienceRole: string;
  /** Plural organisation: "B2B SaaS companies with 20 to 200 people". */
  audienceCompany: string;
  /** Verb phrase completing "helps them …". */
  outcome: string;
  /** Clause completing "Unlike the usual options, …". */
  differentiator: string;
  goals: GoalId[];
  positioning: PositioningId;
}

export interface Pillar {
  id: string;
  kind: PillarKind;
  name: string;
  purpose: string;
  /** Percentage of the calendar given to this pillar. */
  share: number;
  topicIds: string[];
  ideas: { topicId: string; text: string }[];
}

export interface MessagingAngle {
  id: string;
  name: string;
  message: string;
  useWhen: string;
}

export interface Strategy {
  seed: number;
  statement: string;
  pillars: Pillar[];
  angles: MessagingAngle[];
  cadence: Record<Platform, number>;
  stageMix: Record<Stage, number>;
  metrics: string[];
}

export type EmojiPolicy = 'none' | 'light' | 'free';
export type Pronoun = 'we' | 'I';

export interface BrandVoice {
  traits: string[];
  /** Tone sliders run from 0 to 100. */
  formality: number;
  energy: number;
  directness: number;
  pronoun: Pronoun;
  emoji: EmojiPolicy;
  maxHashtags: number;
  vocabulary: { avoid: string; use: string }[];
  banned: string[];
  principles: string[];
}

export type ItemStatus = 'draft' | 'ready' | 'published';

/** A post or thread. It is a library draft until it gets a date, then it shows in the calendar. */
export interface ContentItem {
  id: string;
  platform: Platform;
  title: string;
  /** Threads have several parts; everything else has exactly one. */
  parts: string[];
  templateId: string;
  pillarKind: PillarKind;
  topicId: string;
  stage: Stage;
  status: ItemStatus;
  date?: string;
  time?: string;
  /** Planned by the calendar generator and not edited since, so it is safe to regenerate. */
  generated?: boolean;
  updatedAt: string;
}

export interface Workspace {
  version: 1;
  /** True while the fictional sample company is loaded. */
  demo?: boolean;
  profile: CompanyProfile;
  voice: BrandVoice;
  strategy: Strategy;
  customTopics: Topic[];
  items: ContentItem[];
}
