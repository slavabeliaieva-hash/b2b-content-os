import { numberThread, platformLabel } from './platforms';
import { completeProfile } from './profile';
import { pillarInfo } from './pillars';
import { getTemplate } from './templates';
import { deriveGuidelines } from './voice';
import { addDays } from './dates';
import type { BrandVoice, CompanyProfile, ContentItem, Strategy, Topic } from './types';

export const itemText = (item: Pick<ContentItem, 'parts'>): string => numberThread(item.parts).join('\n\n');

/** Quotes a CSV cell and stops spreadsheet apps from running text as a formula. */
const cell = (value: string): string => {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
};

export const toCSV = (items: ContentItem[], topics: Topic[]): string => {
  const topicName = new Map(topics.map((t) => [t.id, t.name]));
  const header = ['Date', 'Time', 'Platform', 'Title', 'Topic', 'Pillar', 'Format', 'Stage', 'Status', 'Content'];
  const rows = items.map((i) => [
    i.date ?? '', i.time ?? '', platformLabel[i.platform], i.title, topicName.get(i.topicId) ?? '', pillarInfo[i.pillarKind].label,
    getTemplate(i.templateId)?.name ?? '', i.stage, i.status, itemText(i),
  ]);
  return [header, ...rows].map((r) => r.map(cell).join(',')).join('\r\n');
};

const icsText = (s: string): string => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

/** RFC 5545 limits lines to 75 octets. */
const fold = (line: string): string => {
  const encoder = new TextEncoder();
  let out = '';
  let size = 0;
  for (const ch of line) {
    const bytes = encoder.encode(ch).length;
    if (size + bytes > 74) {
      out += '\r\n ';
      size = 1;
    }
    out += ch;
    size += bytes;
  }
  return out;
};

/** Times have no zone, so calendar apps show them in the user's local time. */
export const toICS = (items: ContentItem[], stamp = new Date()): string => {
  const dtstamp = stamp.toISOString().replace(/[-:]|\.\d{3}/g, '');
  const events = items.flatMap((i) => {
    if (!i.date) return [];
    const [h, m] = (i.time ?? '09:00').split(':').map(Number);
    const end = h * 60 + m + 15;
    const day = (d: string) => d.replace(/-/g, '');
    const clock = (min: number) => `${String(Math.floor(min / 60) % 24).padStart(2, '0')}${String(min % 60).padStart(2, '0')}00`;
    return [
      'BEGIN:VEVENT', `UID:${i.id}@b2b-content-os`, `DTSTAMP:${dtstamp}`,
      `DTSTART:${day(i.date)}T${clock(h * 60 + m)}`, `DTEND:${day(end >= 1440 ? addDays(i.date, 1) : i.date)}T${clock(end)}`,
      `SUMMARY:${icsText(`${platformLabel[i.platform]}: ${i.title}`)}`, `DESCRIPTION:${icsText(itemText(i))}`, 'END:VEVENT',
    ];
  });
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//B2B Content OS//EN', 'CALSCALE:GREGORIAN', ...events, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
};

export const strategyToMarkdown = (profile: CompanyProfile, strategy: Strategy): string =>
  [
    `# Content strategy: ${profile.company}`, '', strategy.statement, '', '## Content pillars', '',
    ...strategy.pillars.flatMap((p) => [`### ${p.name} (${p.share}%)`, '', p.purpose, '', ...p.ideas.map((i) => `- ${i.text}`), '']),
    '## Messaging angles', '',
    ...strategy.angles.flatMap((a) => [`**${a.name}.** ${a.message}`, '', `Use when: ${a.useWhen}`, '']),
    '## Weekly rhythm', '', `- LinkedIn: ${strategy.cadence.linkedin} posts`, `- X: ${strategy.cadence.x} posts`, '',
    '## Funnel mix', '', ...Object.entries(strategy.stageMix).map(([k, v]) => `- ${k[0].toUpperCase()}${k.slice(1)}: ${v}%`), '',
    '## What to measure', '', ...strategy.metrics.map((m) => `- ${m}`), '',
  ].join('\n');

export const voiceToMarkdown = (company: string, voice: BrandVoice): string => {
  const g = deriveGuidelines(voice);
  return [
    `# Brand voice: ${company}`, '', `**We are:** ${voice.traits.join(', ')}`, '',
    '## Principles', '', ...voice.principles.map((p) => `- ${p}`), '', '## Do', '', ...g.do.map((x) => `- ${x}`), '', '## Do not', '', ...g.dont.map((x) => `- ${x}`), '',
    '## Vocabulary', '', '| Instead of | Say |', '| --- | --- |', ...voice.vocabulary.map((v) => `| ${v.avoid} | ${v.use} |`), '',
  ].join('\n');
};

/** A prompt for people who want to continue in the AI assistant of their choice. */
export const toPrompt = (item: Pick<ContentItem, 'parts' | 'platform'>, rawProfile: CompanyProfile, voice: BrandVoice): string => {
  const profile = completeProfile(rawProfile);
  const g = deriveGuidelines(voice);
  return [
    `Improve this ${platformLabel[item.platform]} ${item.parts.length > 1 ? 'thread' : 'post'} for ${profile.company}, which provides ${profile.offer}.`,
    `Readers: ${profile.audienceRole} at ${profile.audienceCompany}.`, `Brand traits: ${voice.traits.join(', ')}.`, '',
    'Follow these rules:', ...g.do.map((x) => `- ${x}`), '', 'Do not:', ...g.dont.map((x) => `- ${x}`), '',
    'Keep every [placeholder] as it is. Do not invent facts, numbers or client names.',
    ...(item.platform === 'x' ? ['Keep each post under 280 characters.'] : []), '', 'Draft:', '', itemText(item),
  ].join('\n');
};
