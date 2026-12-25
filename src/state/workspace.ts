import { blankProfile, defaultVoice } from '../data/defaults';
import { createDemoWorkspace } from '../data/demo';
import { getIndustry, industries } from '../data/industries';
import { isISODate } from '../engine/dates';
import { generateStrategy, goals, pillarKinds, positionings } from '../engine/strategy';
import { getTemplate } from '../engine/templates';
import type { Topic, Workspace } from '../engine/types';

export const STORAGE_KEY = 'b2b-content-os:workspace';

export const createBlankWorkspace = (): Workspace => ({
  version: 1, profile: blankProfile, voice: defaultVoice, customTopics: [], items: [],
  strategy: generateStrategy({ ...blankProfile, company: 'Your company', offer: 'your offer', audienceRole: 'your buyers', audienceCompany: 'the companies you serve', outcome: 'reach their goal', differentiator: 'you do it your way' }, getIndustry('saas').topics),
});

export const workspaceTopics = (w: Pick<Workspace, 'profile' | 'customTopics'>): Topic[] => [...w.customTopics, ...getIndustry(w.profile.industryId).topics];

/** Finds a topic in any industry, so older drafts keep their topic after an industry change. */
export const findTopic = (id: string, custom: Topic[]): Topic | undefined =>
  custom.find((t) => t.id === id) ?? industries.flatMap((i) => i.topics).find((t) => t.id === id);

/* -------------------------------- Validation ------------------------------- */

type Guard = (v: unknown) => boolean;
const str: Guard = (v) => typeof v === 'string';
const num: Guard = (v) => typeof v === 'number' && Number.isFinite(v);
const range = (min: number, max: number): Guard => (v) => num(v) && (v as number) >= min && (v as number) <= max;
const oneOf = (...values: string[]): Guard => (v) => typeof v === 'string' && values.includes(v);
const list = (g: Guard, min = 0): Guard => (v) => Array.isArray(v) && v.length >= min && v.every(g);
const maybe = (g: Guard): Guard => (v) => v === undefined || g(v);
const shape = (fields: Record<string, Guard>): Guard => (v) =>
  typeof v === 'object' && v !== null && Object.entries(fields).every(([k, g]) => g((v as Record<string, unknown>)[k]));

const platform = oneOf('linkedin', 'x');
const stage = oneOf('awareness', 'consideration', 'decision');
const kind = oneOf(...pillarKinds);

const sections: Record<string, Guard> = {
  profile: shape({
    company: str, industryId: oneOf(...industries.map((i) => i.id)), offer: str, audienceRole: str, audienceCompany: str, outcome: str, differentiator: str,
    goals: list(oneOf(...goals.map((g) => g.id))), positioning: oneOf(...positionings.map((p) => p.id)),
  }),
  voice: shape({
    traits: list(str), formality: range(0, 100), energy: range(0, 100), directness: range(0, 100), pronoun: oneOf('we', 'I'), emoji: oneOf('none', 'light', 'free'),
    maxHashtags: range(0, 30), vocabulary: list(shape({ avoid: str, use: str })), banned: list(str), principles: list(str),
  }),
  strategy: shape({
    seed: num, statement: str, metrics: list(str),
    pillars: list(shape({ id: str, kind, name: str, purpose: str, share: range(0, 100), topicIds: list(str), ideas: list(shape({ topicId: str, text: str })) }), 1),
    angles: list(shape({ id: str, name: str, message: str, useWhen: str })),
    cadence: shape({ linkedin: range(0, 7), x: range(0, 7) }),
    stageMix: shape({ awareness: num, consideration: num, decision: num }),
  }),
  customTopics: list(shape({ id: str, name: str, phrase: str, problem: str, cost: str, myth: str, truth: str, steps: list(str, 1), metric: str, metricWhy: str, question: str })),
  items: list(shape({
    id: str, platform, title: str, parts: list(str, 1), templateId: (v) => typeof v === 'string' && Boolean(getTemplate(v)), pillarKind: kind, topicId: str, stage,
    status: oneOf('draft', 'ready', 'published'), date: maybe(isISODate), time: maybe((v) => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v)), updatedAt: str,
  })),
};

/** Checks every field before trusting a backup file or stored data. Throws a readable error. */
export const parseWorkspace = (json: string): Workspace => {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    throw new Error('This file is not valid JSON.');
  }
  if (typeof data !== 'object' || data === null || (data as Workspace).version !== 1) {
    throw new Error('This is not a B2B Content OS backup, or it comes from an unsupported version.');
  }
  for (const [name, guard] of Object.entries(sections)) {
    if (!guard((data as Record<string, unknown>)[name])) throw new Error(`The “${name}” section of this file is missing or damaged.`);
  }
  return data as Workspace;
};

export const serializeWorkspace = (w: Workspace): string => JSON.stringify(w, null, 2);

export const loadWorkspace = (): Workspace => {
  let stored: string | null = null;
  try {
    stored = localStorage.getItem(STORAGE_KEY);
    if (stored) return parseWorkspace(stored);
  } catch (error) {
    // Keep unreadable data so that nobody loses work to a bug or a version change.
    if (stored) {
      console.error('Could not read the saved workspace. A copy was kept.', error);
      try {
        localStorage.setItem(`${STORAGE_KEY}:unreadable`, stored);
      } catch { /* storage is full or blocked */ }
    }
  }
  return createDemoWorkspace();
};

export const saveWorkspace = (w: Workspace): boolean => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(w));
    return true;
  } catch {
    return false;
  }
};
