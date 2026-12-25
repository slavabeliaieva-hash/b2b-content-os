/** Rebuilds the generated files in /examples from the demo company. Run with `npm run examples`. */
import { writeFileSync } from 'node:fs';
import { createDemoWorkspace, demoProfile, demoVoice, demoWritten } from '../src/data/demo';
import { getIndustry, industries } from '../src/data/industries';
import { itemText, strategyToMarkdown, toCSV, toICS, voiceToMarkdown } from '../src/engine/export';
import { compose, templatesFor } from '../src/engine/templates';
import type { Platform } from '../src/engine/types';
import { serializeWorkspace } from '../src/state/workspace';

const FIXED = '2027-01-04T08:00:00.000Z';
const write = (name: string, text: string) => writeFileSync(new URL(`../examples/${name}`, import.meta.url), text.endsWith('\n') ? text : `${text}\n`);
const quote = (text: string) => text.split('\n').map((l) => `> ${l.replace(/([#])/g, '\\$1')}`.trimEnd()).join('  \n');

// Fixed ids and dates keep the files identical between runs.
const demo = createDemoWorkspace(FIXED.slice(0, 10));
demo.items = demo.items.map((i, n) => ({ ...i, id: `example-${n + 1}`, updatedAt: FIXED }));
const { topics } = getIndustry(demoProfile.industryId);

const posts = (platform: Platform, title: string) => {
  const finished = demoWritten.filter((d) => d.platform === platform);
  return [
    `# ${title}`, '', 'Millrace is a fictional company. Its clients, quotes and results are invented to show what a finished draft can look like.', '',
    '## Finished examples', '', ...finished.flatMap((d) => [`### ${d.title}`, '', quote(itemText(d)), '']),
    '## Every template, first draft', '', 'These come straight from the app. Text in [square brackets] is for the author to fill in: the app never invents facts, numbers or clients.', '',
    ...templatesFor(platform).flatMap((template, i) => {
      const industry = industries[i % industries.length];
      const topic = industry.topics[i % 5];
      return [`### ${template.name}`, '', `Topic: ${topic.name} (${industry.label}). Best for: ${template.bestFor.charAt(0).toLowerCase()}${template.bestFor.slice(1)}.`, '', quote(itemText({ parts: compose({ template, topic, profile: { ...demoProfile, offer: industry.defaults.offer, audienceRole: industry.defaults.role }, voice: demoVoice, industryLabel: industry.label }) })), ''];
    }),
  ].join('\n');
};

write('linkedin-posts.md', posts('linkedin', 'LinkedIn post examples'));
write('x-threads.md', posts('x', 'X post and thread examples'));
write('content-strategy.md', strategyToMarkdown(demo.profile, demo.strategy));
write('brand-voice.md', voiceToMarkdown(demo.profile.company, demo.voice));
write('content-calendar.csv', toCSV(demo.items.filter((i) => i.date), topics));
write('content-calendar.ics', toICS(demo.items, new Date(FIXED)));
write('workspace.json', serializeWorkspace(demo));
