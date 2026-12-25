import { ctaKeyword, pronouns } from './templates';
import { cap } from './text';
import type { BrandVoice, CompanyProfile, Stage, Topic } from './types';

export interface LeadAngle {
  id: string;
  stage: Stage;
  title: string;
  /** What a reaction to this post tells you about the reader. */
  signal: string;
  topicId: string;
  linkedinTemplate: string;
  xTemplate: string;
}

export interface LeadMagnet {
  id: string;
  format: string;
  title: string;
  promise: string;
  outline: string[];
  keyword: string;
  topicId: string;
}

export interface FollowUp {
  id: string;
  trigger: string;
  message: string;
}

export const stageInfo: Record<Stage, { label: string; reader: string; aim: string }> = {
  awareness: { label: 'Awareness', reader: 'Feels the problem but has not named it', aim: 'Be the one who explains it best' },
  consideration: { label: 'Consideration', reader: 'Knows the problem and compares approaches', aim: 'Show how you work, step by step' },
  decision: { label: 'Decision', reader: 'Is choosing who to work with', aim: 'Reduce the risk of choosing you' },
};

export const leadAngles = (profile: CompanyProfile, topic: Topic): LeadAngle[] => {
  const rows: Omit<LeadAngle, 'id' | 'topicId'>[] = [
    { stage: 'awareness', title: `Why ${topic.problem}`, signal: 'Agreement in the comments means they live with this problem.', linkedinTemplate: 'li-pas', xTemplate: 'x-oneliner' },
    { stage: 'awareness', title: `The number that reveals trouble: ${topic.metric}`, signal: 'Questions about measuring come from people who own the target.', linkedinTemplate: 'li-metric', xTemplate: 'x-metric' },
    { stage: 'awareness', title: `Is it true that ${topic.myth}?`, signal: 'Thoughtful disagreement often comes from experienced buyers.', linkedinTemplate: 'li-myth', xTemplate: 'x-thread-myth' },
    { stage: 'consideration', title: `${cap(topic.phrase)} in ${topic.steps.length} steps`, signal: 'Saves and detailed questions suggest an active project.', linkedinTemplate: 'li-playbook', xTemplate: 'x-thread-playbook' },
    { stage: 'consideration', title: `A self-check on ${topic.phrase}`, signal: 'Anyone who shares a low score has told you where it hurts.', linkedinTemplate: 'li-checklist', xTemplate: 'x-thread-checklist' },
    { stage: 'decision', title: `Questions to ask before buying ${profile.offer}`, signal: 'These readers are evaluating vendors now. Reply the same day.', linkedinTemplate: 'li-buyer', xTemplate: 'x-buyer' },
    { stage: 'decision', title: `How a client improved ${topic.metric}`, signal: 'Requests for details are close to a sales conversation.', linkedinTemplate: 'li-case', xTemplate: 'x-thread-case' },
  ];
  return rows.map((r, i) => ({ ...r, id: `${topic.id}:${i}`, topicId: topic.id }));
};

export const leadMagnets = (profile: CompanyProfile, topic: Topic): LeadMagnet[] => {
  const max = topic.steps.length * 2;
  const base = { topicId: topic.id, keyword: ctaKeyword(topic) };
  return [
    { ...base, id: 'checklist', format: 'One-page checklist', title: `The ${topic.name} Checklist`, promise: `Find the gap in ${topic.phrase} in ten minutes.`, outline: [...topic.steps, `Record your current ${topic.metric}`] },
    {
      ...base, id: 'scorecard', format: 'Scorecard', title: `The ${topic.name} Scorecard`, promise: `Rate ${topic.phrase} from 0 to ${max} and see what to fix first.`,
      outline: ['Score each statement: 0 (never), 1 (sometimes), 2 (always)', ...topic.steps.map((s) => `“${s}”: do we do this?`), 'Low total: start with the first statement', 'Middle: fix the lowest score first', `Close to ${max}: automate what works and move on`],
    },
    {
      ...base, id: 'worksheet', format: 'Workshop worksheet', title: `${topic.name}: a 45-minute team session`, promise: `Get your team to agree on one change to ${topic.phrase}.`,
      outline: [`Warm-up (5 min): ${topic.question}`, `Map (10 min): where do we see that ${topic.problem}?`, `Challenge (10 min): do we act as if ${topic.myth}?`, `Choose (10 min): pick one step to try. For example: ${topic.steps[0]}`, `Commit (10 min): name an owner and a target for ${topic.metric}`],
    },
    {
      ...base, id: 'buyers-guide', format: 'Buyer\'s guide', title: `How to choose ${profile.offer}`, promise: 'Compare vendors on what matters, including when to choose none.',
      outline: ['Signs that you do not need outside help yet', `What good looks like: ${topic.truth}`, 'Seven questions to ask every vendor', `How to run a fair trial and measure ${topic.metric}`, 'Red flags in proposals and contracts'],
    },
  ];
};

export const followUps = (profile: CompanyProfile, voice: BrandVoice, topic: Topic): FollowUp[] => {
  const p = pronouns(voice);
  return [
    { id: 'comment', trigger: 'They left a thoughtful comment', message: `Hi [first name], thanks for your comment on ${topic.phrase}. Your point about [their point] stayed with ${p.us}. How are you handling it at [their company]?` },
    { id: 'resource', trigger: 'They asked for the resource', message: `Hi [first name], here is the checklist: [link]. Most people start with the first box. If you tell ${p.us} which one is hardest for you, ${p.we} can point you to an example.` },
    { id: 'profile', trigger: 'They fit your profile and keep engaging', message: `Hi [first name], ${p.we} noticed you often read about ${topic.phrase}. Is it something you are working on this quarter, or general interest? Either is fine.` },
    { id: 'ready', trigger: 'They described a problem you solve', message: `Hi [first name], what you describe is close to what ${profile.company} helps with. Would a 20-minute call be useful? If it is not a fit, ${p.we} will say so and suggest who to talk to.` },
  ];
};

export const qualifyingQuestions = (topic: Topic): string[] => [
  topic.question,
  `Who owns ${topic.phrase} on your side?`,
  `Do you know your current ${topic.metric}?`,
  'What have you already tried, and what happened?',
  'What happens if nothing changes in the next six months?',
];
