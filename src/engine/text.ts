export const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

export const lower = (s: string): string => s.charAt(0).toLowerCase() + s.slice(1);

/** Turns a clause into a sentence, leaving existing end punctuation alone. */
export const sentence = (s: string): string => {
  const t = cap(s.trim());
  return /[.!?…]$/.test(t) ? t : `${t}.`;
};

/** Things the generator cannot know are written as [square brackets] for the author to fill in. */
export const findPlaceholders = (text: string): string[] => text.match(/\[[^\]\n]+\]/g) ?? [];

export const wordCount = (text: string): number => text.trim().split(/\s+/).filter(Boolean).length;

export const sentences = (text: string): string[] =>
  text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);

export const escapeRegExp = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Matches a word or phrase on its own, not inside a longer word. */
export const wordPattern = (phrase: string, flags = 'gi'): RegExp =>
  new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(phrase.trim())}(?![\\p{L}\\p{N}])`, `${flags}u`);

export const toHashtag = (s: string): string =>
  '#' +
  s
    .replace(/&/g, ' ')
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .map((w) => (w === w.toUpperCase() ? w : cap(w)))
    .join('');

export const slugify = (s: string): string =>
  s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '');
