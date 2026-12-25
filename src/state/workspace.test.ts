import { describe, expect, it, vi } from 'vitest';
import { analyze } from '../engine/analyze';
import example from '../../examples/workspace.json?raw';
import { createDemoWorkspace, demoWritten, demoVoice } from '../data/demo';
import { createBlankWorkspace, loadWorkspace, parseWorkspace, saveWorkspace, serializeWorkspace, STORAGE_KEY } from './workspace';

describe('workspace storage', () => {
  it('survives a round trip', () => {
    for (const w of [createDemoWorkspace('2027-01-04'), createBlankWorkspace()]) expect(parseWorkspace(serializeWorkspace(w))).toEqual(JSON.parse(JSON.stringify(w)));
  });

  it('opens the example in the repository', () => {
    expect(parseWorkspace(example).items.length).toBeGreaterThan(20);
  });

  it('rejects damaged files with a readable message', () => {
    const w = createDemoWorkspace();
    const broken = (change: object) => () => parseWorkspace(JSON.stringify({ ...w, ...change }));
    expect(() => parseWorkspace('nope')).toThrow('not valid JSON');
    expect(() => parseWorkspace('null')).toThrow('not a B2B Content OS backup');
    expect(broken({ version: 9 })).toThrow('unsupported version');
    expect(broken({ items: [{ ...w.items[0], parts: 'text' }] })).toThrow('items');
    expect(broken({ items: [{ ...w.items[0], date: '2027-13-01' }] })).toThrow('items');
    expect(broken({ items: [{ ...w.items[0], templateId: 'gone' }] })).toThrow('items');
    expect(broken({ voice: { ...w.voice, vocabulary: null } })).toThrow('voice');
  });

  it('loads saved work, and keeps a copy of data it cannot read', () => {
    const w = createBlankWorkspace();
    expect(saveWorkspace(w)).toBe(true);
    expect(loadWorkspace().demo).toBeUndefined();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    localStorage.setItem(STORAGE_KEY, '{"version":0}');
    expect(loadWorkspace().demo).toBe(true);
    expect(localStorage.getItem(`${STORAGE_KEY}:unreadable`)).toBe('{"version":0}');
  });
});

describe('demo content', () => {
  it('passes every check the app applies to its users', () => {
    for (const d of demoWritten) {
      expect(analyze(d.parts, d.platform, demoVoice).checks.filter((c) => c.status !== 'pass'), d.title).toEqual([]);
    }
  });
});
