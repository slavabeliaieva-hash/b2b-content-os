import { describe, expect, it } from 'vitest';
import { demoProfile, demoVoice } from '../data/demo';
import { getIndustry } from '../data/industries';
import { generateCalendar, mergeCalendar, postingDays } from './calendar';
import { addDays, isISODate, monthGrid, weekday } from './dates';
import { allocate } from './random';
import { generateStrategy } from './strategy';

const { topics, label } = getIndustry('saas');
const strategy = generateStrategy(demoProfile, topics, 3);
const plan = (extra = {}) => generateCalendar({ profile: demoProfile, voice: demoVoice, strategy, topics, industryLabel: label, start: '2027-03-01', ...extra });

describe('generateCalendar', () => {
  it('stays inside 30 days and off weekends', () => {
    const items = plan();
    for (const i of items) {
      expect(i.date! >= '2027-03-01' && i.date! <= '2027-03-30').toBe(true);
      expect(weekday(i.date!)).toBeLessThan(5);
    }
  });

  it('follows the requested cadence', () => {
    const firstWeek = plan({ cadence: { linkedin: 3, x: 5 } }).filter((i) => i.date! < '2027-03-08');
    expect(firstWeek.filter((i) => i.platform === 'linkedin')).toHaveLength(3);
    expect(firstWeek.filter((i) => i.platform === 'x')).toHaveLength(5);
  });

  it('keeps pillar shares close to the strategy', () => {
    const items = plan({ cadence: { linkedin: 5, x: 5 } });
    for (const p of strategy.pillars) {
      const actual = (items.filter((i) => i.pillarKind === p.kind).length / items.length) * 100;
      expect(Math.abs(actual - p.share)).toBeLessThan(6);
    }
  });

  it('never repeats a topic on consecutive posts or reuses a template and topic pair', () => {
    const li = plan({ cadence: { linkedin: 5, x: 0 } });
    li.slice(1).forEach((i, n) => expect(i.topicId).not.toBe(li[n].topicId));
    expect(new Set(li.map((i) => i.templateId + i.topicId)).size).toBe(li.length);
  });

  it('gives the same plan for the same seed', () => {
    const outline = () => plan().map((i) => [i.date, i.platform, i.title]);
    expect(outline()).toEqual(outline());
  });

  it('handles an empty cadence and a single topic', () => {
    expect(plan({ cadence: { linkedin: 0, x: 0 } })).toEqual([]);
    expect(plan({ topics: topics.slice(0, 1) }).length).toBeGreaterThan(0);
  });
});

describe('mergeCalendar', () => {
  it('replaces untouched drafts and keeps edited, ready and out-of-range posts', () => {
    const first = plan();
    const edited = { ...first[0], generated: undefined, title: 'Mine' };
    const ready = { ...first[1], status: 'ready' as const };
    const later = { ...first[2], date: '2027-06-01' };
    const merged = mergeCalendar([edited, ready, later, ...first.slice(3)], plan(), '2027-03-01');
    expect(merged).toEqual(expect.arrayContaining([edited, ready, later]));
    expect(merged.some((i) => i.id === first[4].id)).toBe(false);
    const slots = merged.map((i) => `${i.date}${i.platform}`);
    expect(new Set(slots).size).toBe(slots.length);
  });
});

describe('helpers', () => {
  it('spreads posting days', () => {
    expect(postingDays(3, false)).toEqual([0, 2, 4]);
    expect(postingDays(5, false)).toEqual([0, 1, 2, 3, 4]);
    expect(postingDays(9, false)).toHaveLength(5);
    expect(postingDays(0, true)).toEqual([]);
  });

  it('allocates whole numbers that add up', () => {
    expect(allocate([1, 1, 1], 100).reduce((a, b) => a + b)).toBe(100);
    expect(allocate([0, 0], 10)).toEqual([0, 0]);
  });

  it('handles month and leap-year boundaries', () => {
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(isISODate('2027-02-30')).toBe(false);
    const grid = monthGrid('2027-08-15');
    expect(grid.length % 7).toBe(0);
    expect(grid).toContain('2027-08-01');
    expect(grid).toContain('2027-08-31');
  });
});
