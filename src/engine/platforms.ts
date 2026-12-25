import type { Platform } from './types';

export const platformLabel: Record<Platform, string> = { linkedin: 'LinkedIn', x: 'X' };
export const X_LIMIT = 280;
export const LINKEDIN_LIMIT = 3000;
/** Approximate point where the LinkedIn feed folds a post behind "see more". */
export const LINKEDIN_FOLD = 210;

const URL_PATTERN = /https?:\/\/[^\s]+/g;
const segmenter = new Intl.Segmenter('en', { granularity: 'grapheme' });

const isLight = (cp: number) =>
  cp <= 4351 || (cp >= 8192 && cp <= 8205) || (cp >= 8208 && cp <= 8223) || (cp >= 8242 && cp <= 8247);

/** Counts the way X does: links are 23, emoji and most non-Latin characters are 2. */
export const xLength = (text: string): number => {
  const links = text.match(URL_PATTERN)?.length ?? 0;
  let total = links * 23;
  for (const { segment } of segmenter.segment(text.replace(URL_PATTERN, ''))) {
    if (/\p{Extended_Pictographic}/u.test(segment)) total += 2;
    else for (const ch of segment) total += isLight(ch.codePointAt(0)!) ? 1 : 2;
  }
  return total;
};

const chop = (text: string, limit: number): string[] => {
  const out: string[] = [];
  let line = '';
  const push = () => {
    if (line) out.push(line);
    line = '';
  };
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (xLength(next) <= limit) {
      line = next;
      continue;
    }
    push();
    let rest = word;
    while (xLength(rest) > limit) {
      let piece = '';
      for (const { segment } of segmenter.segment(rest)) {
        if (xLength(piece + segment) > limit) break;
        piece += segment;
      }
      out.push(piece);
      rest = rest.slice(piece.length);
    }
    line = rest;
  }
  push();
  return out;
};

/** Splits long text into posts that fit on X, breaking at paragraphs, then sentences, then words. */
export const splitIntoThread = (text: string, limit = X_LIMIT): string[] => {
  const parts: string[] = [];
  let current = '';
  const add = (piece: string, joiner: string) => {
    const next = current ? current + joiner + piece : piece;
    if (xLength(next) <= limit) current = next;
    else {
      if (current) parts.push(current);
      current = piece;
    }
  };
  for (const paragraph of text.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean)) {
    if (xLength(paragraph) <= limit) {
      add(paragraph, '\n\n');
      continue;
    }
    let joiner = '\n\n';
    for (const unit of paragraph.split(/\n|(?<=[.!?])\s+/).filter(Boolean)) {
      for (const piece of xLength(unit) <= limit ? [unit] : chop(unit, limit)) {
        add(piece, joiner);
        joiner = paragraph.includes('\n') ? '\n' : ' ';
      }
    }
  }
  if (current) parts.push(current);
  return parts;
};

export const numberThread = (parts: string[]): string[] =>
  parts.length < 2 ? parts : parts.map((p, i) => `${i + 1}/${parts.length} ${p}`);
