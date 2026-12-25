import { LINKEDIN_FOLD, LINKEDIN_LIMIT, numberThread, X_LIMIT, xLength } from './platforms';
import { findPlaceholders } from './text';
import type { BrandVoice, Platform } from './types';
import { lintVoice } from './voice';

export type CheckStatus = 'pass' | 'warn' | 'fail';

export interface Check {
  id: string;
  label: string;
  status: CheckStatus;
  detail: string;
}

export interface Analysis {
  checks: Check[];
  /** Share of checks passed, 0–100. An editing aid, not a prediction of reach. */
  score: number;
}

const CTA_PATTERN = /\?|\b(comment|reply|save|follow|share|pass it on|message|dm|book|download|subscribe|repost|link|send|sign up|read more|details)\b/i;

export const analyze = (parts: string[], platform: Platform, voice: BrandVoice): Analysis => {
  const text = parts.join('\n\n');
  const checks: Check[] = [];
  const add = (id: string, label: string, status: CheckStatus, detail: string) => checks.push({ id, label, status, detail });

  if (!text.trim()) return { checks: [{ id: 'empty', label: 'Draft', status: 'fail', detail: 'Nothing written yet.' }], score: 0 };

  const placeholders = findPlaceholders(text);
  add('placeholders', 'Details filled in', placeholders.length ? 'fail' : 'pass',
    placeholders.length ? `${placeholders.length} still to replace, starting with ${placeholders[0]}` : 'No placeholders left.');

  if (platform === 'linkedin') {
    add('length', 'Length', text.length > LINKEDIN_LIMIT ? 'fail' : text.length < 200 || text.length > 1800 ? 'warn' : 'pass',
      text.length > LINKEDIN_LIMIT ? `${text.length} characters; LinkedIn stops at ${LINKEDIN_LIMIT}.`
        : text.length < 200 ? `${text.length} characters. Consider adding an example.`
          : text.length > 1800 ? `${text.length} characters. Consider cutting a section.` : `${text.length} characters.`);
  } else {
    // Threads are numbered when copied, so the numbers count towards the limit.
    const over = numberThread(parts).map((p, i) => ({ i, n: xLength(p) })).filter((p) => p.n > X_LIMIT);
    add('length', 'Length', over.length ? 'fail' : 'pass',
      over.length ? `${parts.length > 1 ? `Post ${over.map((o) => o.i + 1).join(', ')} is` : `${over[0].n} characters, which is`} over the ${X_LIMIT} limit.` : `Every post fits in ${X_LIMIT} characters.`);
  }

  const hook = parts[0].split(/\n/).find((l) => l.trim()) ?? '';
  const hookLimit = platform === 'linkedin' ? LINKEDIN_FOLD : 140;
  add('hook', 'Opening line', hook.length <= hookLimit ? 'pass' : 'warn',
    hook.length <= hookLimit ? `${hook.length} characters, visible before the fold.` : `${hook.length} characters. Aim for ${hookLimit} or fewer.`);

  const last = parts.length > 1 ? parts[parts.length - 1] : text.replace(/(#[\p{L}\p{N}]+\s*)+$/u, '').trim().split(/\n{2,}/).slice(-2).join('\n');
  add('cta', 'Clear next step', CTA_PATTERN.test(last) ? 'pass' : 'warn',
    CTA_PATTERN.test(last) ? 'Ends with a question or an action.' : 'The ending does not ask the reader for anything.');

  if (platform === 'linkedin') {
    const longest = Math.max(...text.split(/\n+/).map((l) => l.length));
    add('scan', 'Easy to scan', longest <= 320 ? 'pass' : 'warn',
      longest <= 320 ? 'Paragraphs are short enough for a phone.' : `The longest paragraph has ${longest} characters. Break it up.`);
  }

  const tags = text.match(/(?<!\S)#[\p{L}\p{N}_]+/gu)?.length ?? 0;
  add('hashtags', 'Hashtags', tags <= voice.maxHashtags ? 'pass' : 'warn', tags <= voice.maxHashtags ? `${tags} used, limit ${voice.maxHashtags}.` : `${tags} used; your limit is ${voice.maxHashtags}.`);

  const issues = lintVoice(text, voice);
  add('voice', 'Brand voice', issues.length === 0 ? 'pass' : issues.length < 3 ? 'warn' : 'fail',
    issues.length === 0 ? 'Matches your voice guide.' : issues.slice(0, 3).map((i) => i.message).join('. ') + '.');

  const points = { pass: 1, warn: 0.5, fail: 0 };
  return { checks, score: Math.round((checks.reduce((s, c) => s + points[c.status], 0) / checks.length) * 100) };
};
