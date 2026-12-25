import { generateCalendar, newId } from '../engine/calendar';
import { addDays, todayISO, weekday } from '../engine/dates';
import { generateStrategy } from '../engine/strategy';
import { findPlaceholders } from '../engine/text';
import type { BrandVoice, CompanyProfile, ContentItem, Workspace } from '../engine/types';
import { defaultVoice } from './defaults';
import { getIndustry } from './industries';

/** Millrace is a fictional company. Its clients and figures are invented for the demo. */
export const demoProfile: CompanyProfile = {
  company: 'Millrace',
  industryId: 'saas',
  offer: 'onboarding analytics software',
  audienceRole: 'heads of customer success',
  audienceCompany: 'B2B SaaS companies with 20 to 200 people',
  outcome: 'spot stalled accounts before they turn into cancellations',
  differentiator: 'Millrace watches what customers finish, not how often they log in',
  goals: ['leads', 'authority'],
  positioning: 'specialist',
};

export const demoVoice: BrandVoice = {
  ...defaultVoice,
  traits: ['Calm', 'Precise', 'Generous'],
  vocabulary: [...defaultVoice.vocabulary, { avoid: 'users', use: 'customers' }],
};

type Written = Pick<ContentItem, 'platform' | 'title' | 'parts' | 'templateId' | 'pillarKind' | 'topicId' | 'stage'>;

export const demoWritten: Written[] = [
  {
    platform: 'linkedin', title: 'What we got wrong about customer onboarding', templateId: 'li-mistake', pillarKind: 'story', topicId: 'saas.onboarding', stage: 'awareness',
    parts: [`We got customer onboarding wrong before we got it right.

Our first version had 14 emails, a welcome video and a certificate. Customers opened the emails. Then they went quiet.

In March, one of them told us on a call: “I know everything your product can do. I still haven't done anything with it.”

That sentence cost us a sprint and saved us a year.

We deleted 11 of the 14 emails. Now we ask every new account to finish one thing in the first week. They find a single customer who is about to stall.

One finished workflow taught people more than all our emails did.

What is the one thing you want a new account to finish?

#Onboarding #B2BSaaS`],
  },
  {
    platform: 'x', title: 'Thread: customer onboarding step by step', templateId: 'x-thread-playbook', pillarKind: 'playbook', topicId: 'saas.onboarding', stage: 'consideration',
    parts: [
      'Most onboarding plans list everything a customer could do.\n\nA good one names the single thing they must do.\n\nHere is how we find it:',
      'Pull up ten customers who renewed twice.\n\nWrite down what each of them had finished by day 14. Ignore logins. Look for completed work.',
      'Do the same for ten who cancelled.\n\nThe action that appears in the first list and is missing from the second is your candidate.',
      'Now remove every setup step that does not lead there.\n\nThis is the uncomfortable part. Somebody on your team built those steps.',
      'Give each new account a named owner and one check on day 14: finished or not?\n\nIf not, call. An email will not do it.',
      'Track one number: time to first value.\n\nIt moves weeks before retention does, so you still have time to act.\n\nWhat is the action in your product?',
    ],
  },
  {
    platform: 'linkedin', title: 'Case study: churn prevention', templateId: 'li-case', pillarKind: 'proof', topicId: 'saas.churn', stage: 'decision',
    parts: [`A payroll software company came to us with a familiar problem: cancellations felt like a surprise every quarter.

They already had a health score. It was green for nine of the last ten accounts that left.

The score counted logins. One keen person logging in every day kept it green while the rest of the team had moved on.

What we changed together:
1. Listed the last useful thing each lost account had done
2. Found what dropped first: the number of teams running payroll reports
3. Set an alert on that number and gave it an owner

Two quarters later, they hear about trouble about seven weeks before renewal instead of on the day.

What we would do differently: involve the support team from the start. They knew which accounts were unhappy long before the data did.

If this sounds familiar, send us a message and tell us where you are stuck.

#Churn #B2BSaaS`],
  },
];

const previousWorkday = (iso: string, back: number): string => {
  let day = iso;
  for (let left = back; left > 0; ) {
    day = addDays(day, -1);
    if (weekday(day) < 5) left--;
  }
  return day;
};

export const createDemoWorkspace = (today = todayISO()): Workspace => {
  const industry = getIndustry(demoProfile.industryId);
  const strategy = generateStrategy(demoProfile, industry.topics, 7);
  const planned = generateCalendar({ profile: demoProfile, voice: demoVoice, strategy, topics: industry.topics, industryLabel: industry.label, start: today });
  let ready = 3;
  const calendar = planned.map((i): ContentItem => (ready > 0 && findPlaceholders(i.parts.join()).length === 0 && ready-- ? { ...i, status: 'ready' } : i));
  const now = new Date().toISOString();
  const [mistake, thread, caseStudy] = demoWritten;
  return {
    version: 1, demo: true, profile: demoProfile, voice: demoVoice, strategy, customTopics: [],
    items: [
      { ...mistake, id: newId(), status: 'published', date: previousWorkday(today, 3), time: '08:30', updatedAt: now },
      { ...thread, id: newId(), status: 'published', date: previousWorkday(today, 1), time: '12:00', updatedAt: now },
      { ...caseStudy, id: newId(), status: 'draft', updatedAt: now },
      ...calendar,
    ],
  };
};
