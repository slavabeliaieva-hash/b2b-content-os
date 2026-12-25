import { describe, expect, it } from 'vitest';
import { demoProfile, demoVoice } from '../data/demo';
import { getIndustry, industries } from '../data/industries';
import { analyze } from './analyze';
import { itemText, strategyToMarkdown, toCSV, toICS, toPrompt } from './export';
import { followUps, leadAngles, leadMagnets } from './leads';
import { numberThread, splitIntoThread, xLength } from './platforms';
import { generateStrategy, goals, positionings } from './strategy';
import { getTemplate } from './templates';
import { applyVoice, deriveGuidelines, lintVoice } from './voice';
import type { ContentItem } from './types';

const { topics } = getIndustry('saas');

describe('strategy', () => {
  it('is complete for every industry, goal and positioning', () => {
    for (const industry of industries) for (const goal of goals) for (const position of positionings) {
      const s = generateStrategy({ ...demoProfile, goals: [goal.id], positioning: position.id }, industry.topics, 2);
      expect(s.pillars.reduce((n, p) => n + p.share, 0)).toBe(100);
      expect(s.stageMix.awareness + s.stageMix.consideration + s.stageMix.decision).toBe(100);
      expect(s.pillars.length).toBeGreaterThanOrEqual(4);
      expect(s.angles).toHaveLength(5);
      expect(s.metrics.length).toBeGreaterThan(0);
    }
  });

  it('reacts to goals and positioning', () => {
    const share = (goal: 'leads' | 'community', kind: string) => generateStrategy({ ...demoProfile, goals: [goal] }, topics).pillars.find((p) => p.kind === kind)?.share ?? 0;
    expect(share('leads', 'offer')).toBeGreaterThan(share('community', 'offer'));
    const top = generateStrategy({ ...demoProfile, goals: ['authority'], positioning: 'challenger' }, topics).pillars[0];
    expect(top.kind).toBe('opinion');
  });

  it('changes with the seed and works without goals or with one topic', () => {
    expect(generateStrategy(demoProfile, topics, 1)).toEqual(generateStrategy(demoProfile, topics, 1));
    expect(generateStrategy(demoProfile, topics, 1).pillars).not.toEqual(generateStrategy(demoProfile, topics, 2).pillars);
    expect(generateStrategy({ ...demoProfile, goals: [] }, topics.slice(0, 1)).pillars.length).toBeGreaterThan(0);
  });
});

describe('X length and threads', () => {
  it('counts links and emoji the way X does', () => {
    expect(xLength('hello')).toBe(5);
    expect(xLength('https://example.com/a/very/long/path/that/goes/on')).toBe(23);
    expect(xLength('👩‍👩‍👧')).toBe(2);
    expect(xLength('日本')).toBe(4);
    expect(xLength('“quoted” – don’t')).toBe(16);
  });

  it('splits long text without losing words or breaking the limit', () => {
    const text = Array.from({ length: 12 }, (_, i) => `Paragraph ${i} has a first sentence. It also has a second one that is a little longer than the first.`).join('\n\n') + `\n\n${'word '.repeat(150)}\n\n${'x'.repeat(700)}`;
    const parts = splitIntoThread(text);
    for (const p of parts) expect(xLength(p)).toBeLessThanOrEqual(280);
    expect(parts.join('').replace(/\s/g, '')).toBe(text.replace(/\s/g, ''));
  });

  it('numbers threads but not single posts', () => {
    expect(numberThread(['a'])).toEqual(['a']);
    expect(numberThread(['a', 'b'])).toEqual(['1/2 a', '2/2 b']);
  });
});

describe('voice', () => {
  it('replaces vocabulary as whole words and keeps capitals', () => {
    expect(applyVoice('Leverage data. Users leveraged it.', demoVoice)).toBe('Use data. Customers leveraged it.');
  });

  it('follows formality in both directions', () => {
    expect(applyVoice("We don't know. It’s late.", { ...demoVoice, formality: 90 })).toBe('We do not know. It is late.');
    expect(applyVoice('We do not know what it is.', { ...demoVoice, formality: 10 })).toBe("We don't know what it is.");
  });

  it('removes emoji and exclamation marks only when the voice says so', () => {
    expect(applyVoice('Done! 🎉 Next', { ...demoVoice, energy: 20, emoji: 'none' })).toBe('Done. Next');
    expect(applyVoice('Done! 🎉', { ...demoVoice, energy: 90, emoji: 'free' })).toBe('Done! 🎉');
    expect(applyVoice('1. First\n#1 pick', { ...demoVoice, emoji: 'none' })).toBe('1. First\n#1 pick');
  });

  it('is stable when applied twice', () => {
    const once = applyVoice("Don't leverage it!", demoVoice);
    expect(applyVoice(once, demoVoice)).toBe(once);
  });

  it('reports banned words, hedges and long sentences', () => {
    const ids = lintVoice(`This is maybe a game-changer. ${'word '.repeat(40)}.`, demoVoice).map((i) => i.id.split(':')[0]);
    expect(ids).toEqual(expect.arrayContaining(['banned', 'hedges', 'long']));
    expect(lintVoice('We adjust the plan.', demoVoice)).toEqual([]);
  });

  it('derives rules from the settings', () => {
    expect(deriveGuidelines({ ...demoVoice, emoji: 'none' }).dont).toContain('Use emoji.');
    expect(deriveGuidelines({ ...demoVoice, maxHashtags: 0 }).dont).toContain('Add hashtags.');
  });
});

describe('analyze', () => {
  const status = (text: string | string[], id: string, platform: 'linkedin' | 'x' = 'linkedin') => analyze([text].flat(), platform, demoVoice).checks.find((c) => c.id === id)?.status;

  it('fails unfinished and oversized drafts', () => {
    expect(status('Result: [before] to [after].', 'placeholders')).toBe('fail');
    expect(status('a'.repeat(281), 'length', 'x')).toBe('fail');
    expect(status(['fine', 'a'.repeat(281)], 'length', 'x')).toBe('fail');
    expect(status(['fine', 'a'.repeat(278)], 'length', 'x')).toBe('fail');
    expect(analyze([''], 'x', demoVoice).score).toBe(0);
  });

  it('finds the call to action above hashtags', () => {
    expect(status('Hook.\n\nBody.\n\nWhat would you add?\n\n#One #Two', 'cta')).toBe('pass');
    expect(status('Hook.\n\nBody.\n\nThe end.', 'cta')).toBe('warn');
  });
});

describe('lead generation', () => {
  it('offers angles for each stage with templates that exist', () => {
    for (const t of topics) {
      const angles = leadAngles(demoProfile, t);
      expect(new Set(angles.map((a) => a.stage)).size).toBe(3);
      for (const a of angles) {
        expect(getTemplate(a.linkedinTemplate)?.platform).toBe('linkedin');
        expect(getTemplate(a.xTemplate)?.platform).toBe('x');
      }
    }
    expect(leadMagnets(demoProfile, topics[0])).toHaveLength(4);
    expect(followUps(demoProfile, demoVoice, topics[0]).every((f) => f.message.includes('[first name]'))).toBe(true);
  });
});

describe('export', () => {
  const item: ContentItem = {
    id: '1', platform: 'x', title: '=SUM(A1), "quoted"', parts: ['One; two, three', 'Line\nbreak ' + 'é'.repeat(80)], templateId: 'x-thread-playbook', pillarKind: 'playbook', topicId: topics[0].id,
    stage: 'awareness', status: 'draft', date: '2027-12-31', time: '23:50', updatedAt: '',
  };

  it('writes safe CSV', () => {
    const csv = toCSV([item], topics);
    expect(csv).toContain('"\'=SUM(A1), ""quoted"""');
    expect(csv).toContain('"Onboarding"');
  });

  it('writes valid calendar files, including events past midnight', () => {
    const ics = toICS([item, { ...item, id: '2', date: undefined }], new Date('2027-01-01T00:00:00Z'));
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(1);
    expect(ics).toContain('DTSTART:20271231T235000');
    expect(ics).toContain('DTEND:20280101T000500');
    expect(ics).toContain('One\\; two\\, three');
    for (const line of ics.split('\r\n')) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
  });

  it('exports strategy and prompts as text', () => {
    expect(strategyToMarkdown(demoProfile, generateStrategy(demoProfile, topics))).toContain('# Content strategy: Millrace');
    expect(toPrompt(item, demoProfile, demoVoice)).toContain(itemText(item));
  });
});
