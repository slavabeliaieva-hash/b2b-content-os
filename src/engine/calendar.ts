import { addDays, weekday } from './dates';
import { createRandom, shuffle } from './random';
import { compose, templatesFor, type Template } from './templates';
import type { BrandVoice, CompanyProfile, ContentItem, Pillar, Platform, Stage, Strategy, Topic } from './types';

export interface CalendarOptions {
  profile: CompanyProfile;
  voice: BrandVoice;
  strategy: Strategy;
  topics: Topic[];
  industryLabel: string;
  start: string;
  days?: number;
  /** Posts per week for each platform. Defaults to the strategy's cadence. */
  cadence?: Record<Platform, number>;
  includeWeekends?: boolean;
  seed?: number;
}

export const PLATFORM_TIMES: Record<Platform, string> = { linkedin: '08:30', x: '12:00' };

/** Which weekdays (Monday = 0) to post on, spread as evenly as the available days allow. */
export const postingDays = (perWeek: number, includeWeekends: boolean): number[] => {
  const available = includeWeekends ? 7 : 5;
  const n = Math.max(0, Math.min(Math.round(perWeek), available));
  return Array.from({ length: n }, (_, i) => Math.floor(((i + 0.5) * available) / n));
};

/** Smooth weighted round-robin: keeps shares accurate without posting the same pillar twice in a row. */
const createPillarPicker = (pillars: Pillar[]) => {
  const active = pillars.filter((p) => p.share > 0);
  const pool = active.length ? active : pillars;
  const total = pool.reduce((s, p) => s + Math.max(p.share, 1), 0);
  const credit = new Map(pool.map((p) => [p.id, 0]));
  return () => {
    for (const p of pool) credit.set(p.id, credit.get(p.id)! + Math.max(p.share, 1));
    const next = pool.reduce((best, p) => (credit.get(p.id)! > credit.get(best.id)! ? p : best));
    credit.set(next.id, credit.get(next.id)! - total);
    return next;
  };
};

let counter = 0;
export const newId = (): string => globalThis.crypto?.randomUUID?.() ?? `item-${Date.now().toString(36)}-${(counter++).toString(36)}`;

export const generateCalendar = (options: CalendarOptions): ContentItem[] => {
  const { profile, voice, strategy, topics, industryLabel, start, days = 30, cadence = strategy.cadence, includeWeekends = false, seed = strategy.seed } = options;
  if (!strategy.pillars.length || !topics.length) return [];
  const random = createRandom(seed);
  const byId = new Map(topics.map((t) => [t.id, t]));
  const items: ContentItem[] = [];

  for (const platform of ['linkedin', 'x'] as Platform[]) {
    const active = new Set(postingDays(cadence[platform], includeWeekends));
    const nextPillar = createPillarPicker(strategy.pillars);
    const templateUses = new Map<string, number>();
    const topicUses = new Map<string, number>();
    const seen = new Set<string>();
    const stageCount: Record<Stage, number> = { awareness: 0, consideration: 0, decision: 0 };
    const order = new Map(shuffle(topics, random).map((t, i) => [t.id, i]));
    let planned = 0;
    let lastTopic = '';

    const uses = (map: Map<string, number>, id: string) => map.get(id) ?? 0;
    const bump = (map: Map<string, number>, id: string) => map.set(id, uses(map, id) + 1);
    /** How far a stage is behind its target share. */
    const deficit = (stage: Stage) => (strategy.stageMix[stage] / 100) * (planned + 1) - stageCount[stage];

    for (let i = 0; i < days; i++) {
      const date = addDays(start, i);
      if (!active.has(weekday(date))) continue;
      const pillar = nextPillar();
      const template = templatesFor(platform)
        .filter((t) => t.kind === pillar.kind)
        .reduce<Template | undefined>((best, t) => {
          if (!best) return t;
          const diff = uses(templateUses, t.id) - uses(templateUses, best.id);
          return diff < 0 || (diff === 0 && deficit(t.stage) > deficit(best.stage)) ? t : best;
        }, undefined)!;

      const known = pillar.topicIds.map((id) => byId.get(id)).filter((t): t is Topic => Boolean(t));
      const cost = (t: Topic) =>
        (seen.has(`${template.id}|${t.id}`) ? 1000 : 0) + (t.id === lastTopic ? 100 : 0) + uses(topicUses, t.id) * 10 + order.get(t.id)! / topics.length;
      const topic = (known.length ? known : topics).reduce((best, t) => (cost(t) < cost(best) ? t : best));

      bump(templateUses, template.id);
      bump(topicUses, topic.id);
      seen.add(`${template.id}|${topic.id}`);
      stageCount[template.stage]++;
      planned++;
      lastTopic = topic.id;

      items.push({
        id: newId(), platform, title: template.title(topic),
        parts: compose({ template, topic, profile, voice, industryLabel }),
        templateId: template.id, pillarKind: pillar.kind, topicId: topic.id, stage: template.stage,
        status: 'draft', date, time: PLATFORM_TIMES[platform], generated: true, updatedAt: new Date().toISOString(),
      });
    }
  }
  return items.sort(byDate);
};

export const byDate = (a: ContentItem, b: ContentItem): number =>
  `${a.date ?? '9999'}${a.time ?? ''}`.localeCompare(`${b.date ?? '9999'}${b.time ?? ''}`);

/**
 * Adds a new plan to existing items. Only untouched generated drafts inside the
 * new date range are replaced; anything edited, ready or published is kept.
 */
export const mergeCalendar = (existing: ContentItem[], planned: ContentItem[], start: string, days = 30): ContentItem[] => {
  const end = addDays(start, days);
  const replaceable = (i: ContentItem) => Boolean(i.generated && i.status === 'draft' && i.date && i.date >= start && i.date < end);
  const kept = existing.filter((i) => !replaceable(i));
  const taken = new Set(kept.filter((i) => i.date).map((i) => `${i.date}|${i.platform}`));
  return [...kept, ...planned.filter((p) => !taken.has(`${p.date}|${p.platform}`))];
};
