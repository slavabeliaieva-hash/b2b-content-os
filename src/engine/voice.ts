import { cap, sentences, wordCount, wordPattern } from './text';
import type { BrandVoice, EmojiPolicy } from './types';

const CONTRACTIONS: [full: string, short: string][] = [
  ['do not', "don't"], ['does not', "doesn't"], ['did not', "didn't"], ['is not', "isn't"], ['are not', "aren't"],
  ['cannot', "can't"], ['will not', "won't"], ['would not', "wouldn't"], ['should not', "shouldn't"],
  ['it is', "it's"], ['you are', "you're"], ['we are', "we're"], ['they are', "they're"], ['that is', "that's"],
  ['I am', "I'm"], ['I have', "I've"], ['we have', "we've"], ['I would', "I'd"], ['we would', "we'd"], ['I will', "I'll"], ['we will', "we'll"],
];

export const HEDGES = ['just', 'maybe', 'perhaps', 'sort of', 'kind of', 'i think', 'we think', 'basically', 'somewhat', 'a bit'];

const EMOJI = /\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier}|\u200D\p{Extended_Pictographic})*/gu;
const EMOJI_LIMIT: Record<EmojiPolicy, number> = { none: 0, light: 3, free: 12 };

export const countEmoji = (text: string): number => text.match(EMOJI)?.length ?? 0;

const matchCase = (found: string, replacement: string) => (/^\p{Lu}/u.test(found) ? cap(replacement) : replacement);

/** Longest sentence the voice allows, in words. */
export const sentenceLimit = (voice: BrandVoice): number => Math.round(32 - voice.directness * 0.14);

/** Rewrites text to follow the mechanical parts of the voice. Safe to run more than once. */
export const applyVoice = (text: string, voice: BrandVoice): string => {
  let out = text;
  for (const { avoid, use } of voice.vocabulary) {
    if (avoid.trim() && use.trim()) out = out.replace(wordPattern(avoid), (m) => matchCase(m, use.trim()));
  }
  if (voice.formality >= 65) {
    for (const [full, short] of CONTRACTIONS) {
      out = out.replace(wordPattern(short.replace("'", '’')), (m) => matchCase(m, full));
      out = out.replace(wordPattern(short), (m) => matchCase(m, full));
    }
  } else if (voice.formality <= 40) {
    for (const [full, short] of CONTRACTIONS) {
      // Only before another word, so "say what it is." is left alone.
      out = out.replace(new RegExp(wordPattern(full).source + '(?= \\p{L})', 'giu'), (m) => matchCase(m, short));
    }
  }
  if (voice.energy < 50) out = out.replace(/!+/g, '.');
  if (voice.emoji === 'none') out = out.replace(EMOJI, '').replace(/ {2,}/g, ' ').replace(/^ +| +$/gm, '');
  return out;
};

export interface VoiceIssue {
  id: string;
  message: string;
  excerpt?: string;
}

/** Finds the places where text breaks the voice. */
export const lintVoice = (text: string, voice: BrandVoice): VoiceIssue[] => {
  const issues: VoiceIssue[] = [];
  for (const word of voice.banned.filter((w) => w.trim())) {
    if (wordPattern(word).test(text)) issues.push({ id: `banned:${word}`, message: `“${word}” is on your avoid list`, excerpt: word });
  }
  for (const { avoid, use } of voice.vocabulary) {
    if (avoid.trim() && wordPattern(avoid).test(text)) {
      issues.push({ id: `vocab:${avoid}`, message: use.trim() ? `Say “${use}” instead of “${avoid}”` : `Avoid “${avoid}”`, excerpt: avoid });
    }
  }
  const limit = sentenceLimit(voice);
  for (const s of sentences(text)) {
    const n = wordCount(s);
    if (n > limit) issues.push({ id: `long:${s}`, message: `A sentence has ${n} words; your limit is ${limit}`, excerpt: s });
  }
  if (voice.directness >= 60) {
    const hedges = HEDGES.filter((h) => wordPattern(h).test(text));
    if (hedges.length) issues.push({ id: 'hedges', message: `Hedging weakens the point: ${hedges.map((h) => `“${h}”`).join(', ')}`, excerpt: hedges[0] });
  }
  if (voice.formality >= 65 && CONTRACTIONS.some(([, short]) => wordPattern(short).test(text.replace(/’/g, "'")))) {
    issues.push({ id: 'contractions', message: 'Your voice is formal, so write contractions out in full' });
  }
  if (voice.energy < 50 && text.includes('!')) issues.push({ id: 'exclamation', message: 'Your voice is calm, so drop the exclamation marks', excerpt: '!' });
  const emoji = countEmoji(text);
  if (emoji > EMOJI_LIMIT[voice.emoji]) {
    issues.push({ id: 'emoji', message: voice.emoji === 'none' ? 'Your voice does not use emoji' : `${emoji} emoji; your limit is ${EMOJI_LIMIT[voice.emoji]}` });
  }
  return issues;
};

/** Plain-language rules derived from the sliders and settings. */
export const deriveGuidelines = (voice: BrandVoice): { do: string[]; dont: string[] } => {
  const yes: string[] = [];
  const no: string[] = [];
  yes.push(`Keep sentences under ${sentenceLimit(voice)} words.`);
  yes.push(voice.pronoun === 'I' ? 'Write in the first person singular. One person is speaking.' : 'Write as “we”. The company speaks as a team.');
  if (voice.formality >= 65) {
    yes.push('Write words out in full and use complete sentences.');
    no.push('Use contractions or slang.');
  } else if (voice.formality <= 40) {
    yes.push('Use contractions, the way you would in conversation.');
    no.push('Write like a press release.');
  } else {
    yes.push('Aim for the tone of a good work email: friendly, not chatty.');
  }
  if (voice.directness >= 60) {
    yes.push('State the point first, then explain it.');
    no.push('Soften claims with “just”, “maybe” or “I think”.');
  } else {
    yes.push('Show your reasoning and leave room for other views.');
  }
  if (voice.energy < 50) no.push('Use exclamation marks. Let the facts carry the weight.');
  else yes.push('Let enthusiasm show, with one exclamation mark at most.');
  if (voice.emoji === 'none') no.push('Use emoji.');
  else yes.push(`Use up to ${EMOJI_LIMIT[voice.emoji]} emoji per post, only where they help scanning.`);
  no.push(voice.maxHashtags === 0 ? 'Add hashtags.' : `Use more than ${voice.maxHashtags} hashtag${voice.maxHashtags === 1 ? '' : 's'} per post.`);
  if (voice.banned.length) no.push(`Use these words: ${voice.banned.join(', ')}.`);
  return { do: yes, dont: no };
};

