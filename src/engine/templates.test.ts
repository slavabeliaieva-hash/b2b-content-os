import { describe, expect, it } from 'vitest';
import { blankProfile } from '../data/defaults';
import { demoProfile, demoVoice } from '../data/demo';
import { industries } from '../data/industries';
import { LINKEDIN_LIMIT, X_LIMIT, xLength } from './platforms';
import { pillarKinds } from './strategy';
import { compose, ctas, hooks, templates, templatesFor } from './templates';
import type { BrandVoice } from './types';

const topics = industries.flatMap((i) => i.topics);
const voices: BrandVoice[] = [demoVoice, { ...demoVoice, pronoun: 'I', formality: 90 }, { ...demoVoice, formality: 10 }];

describe('templates', () => {
  it('have unique ids and refer to hooks and endings that exist', () => {
    expect(new Set(templates.map((t) => t.id)).size).toBe(templates.length);
    for (const t of templates) {
      expect(['none', ...hooks.map((h) => h.id)]).toContain(t.hookId);
      expect(ctas.map((c) => c.id)).toContain(t.ctaId);
    }
  });

  it('cover every pillar on both platforms', () => {
    for (const platform of ['linkedin', 'x'] as const) {
      const kinds = new Set(templatesFor(platform).map((t) => t.kind));
      expect([...kinds].sort()).toEqual([...pillarKinds].sort());
    }
  });

  it('produce clean text within platform limits for every topic and voice', () => {
    for (const voice of voices) {
      for (const topic of topics) {
        for (const template of templates) {
          const parts = compose({ template, topic, profile: demoProfile, voice, industryLabel: 'B2B SaaS' });
          const where = `${template.id} / ${topic.id}`;
          expect(parts.length, where).toBeGreaterThan(template.format === 'thread' ? 3 : 0);
          for (const part of parts) {
            expect(part, where).not.toMatch(/undefined|null|\$\{|\.\.|\?\.| {2}/);
            if (template.platform === 'x') expect(xLength(part), `${where}: ${part}`).toBeLessThanOrEqual(X_LIMIT - 6);
            else expect(part.length, where).toBeLessThanOrEqual(LINKEDIN_LIMIT);
          }
        }
      }
    }
  });

  it('writes in the chosen person', () => {
    const template = templates.find((t) => t.id === 'li-mistake')!;
    const [text] = compose({ template, topic: topics[0], profile: demoProfile, voice: { ...demoVoice, pronoun: 'I' } });
    expect(text).toMatch(/^I had the wrong idea/);
    expect(text).not.toMatch(/\b(we|our|us)\b/i);
  });

  it('shows placeholders when the profile is empty', () => {
    const template = templates.find((t) => t.id === 'li-buyer')!;
    expect(compose({ template, topic: topics[0], profile: blankProfile, voice: demoVoice })[0]).toContain('[what you sell]');
  });
});

describe('topic library', () => {
  it('follows the grammar contract', () => {
    for (const t of topics) {
      for (const field of [t.phrase, t.problem, t.cost, t.myth, t.truth, t.metric, t.metricWhy]) expect(field, t.id).not.toMatch(/[.!?]$/);
      for (const clause of [t.problem, t.cost, t.truth, t.metricWhy]) expect(clause, t.id).toMatch(/^(\p{Ll}|AI )/u);
      for (const s of t.steps) expect(s, t.id).toMatch(/^\p{Lu}.*[^.]$/u);
      expect(t.steps).toHaveLength(5);
      expect(t.question).toMatch(/\?$/);
    }
    expect(new Set(topics.map((t) => t.id)).size).toBe(topics.length);
  });
});
