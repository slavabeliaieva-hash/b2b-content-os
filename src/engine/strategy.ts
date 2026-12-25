import { allocate, createRandom, shuffle } from './random';
import { cap } from './text';
import type { CompanyProfile, GoalId, MessagingAngle, Pillar, PillarKind, Platform, PositioningId, Stage, Strategy, Topic } from './types';

type Weights = Record<PillarKind, number>;

export const goals: { id: GoalId; label: string; hint: string }[] = [
  { id: 'leads', label: 'Generate qualified leads', hint: 'More playbooks, proof and offers' },
  { id: 'authority', label: 'Build authority', hint: 'More teaching and opinion' },
  { id: 'launch', label: 'Launch something new', hint: 'More stories and offers' },
  { id: 'community', label: 'Grow an audience', hint: 'More conversation and stories' },
  { id: 'retention', label: 'Keep existing customers', hint: 'More education and how-to' },
];

export const positionings: { id: PositioningId; label: string; hint: string }[] = [
  { id: 'specialist', label: 'Specialist', hint: 'You know one problem deeply' },
  { id: 'challenger', label: 'Challenger', hint: 'You disagree with how it is usually done' },
  { id: 'premium', label: 'Premium', hint: 'You cost more and can prove why' },
  { id: 'accessible', label: 'Accessible', hint: 'You make a complex thing simple' },
];

const GOAL_WEIGHTS: Record<GoalId, Weights> = {
  leads: { education: 2, opinion: 1, proof: 3, playbook: 3, story: 1, offer: 3 },
  authority: { education: 3, opinion: 3, proof: 2, playbook: 2, story: 1, offer: 0 },
  launch: { education: 2, opinion: 1, proof: 2, playbook: 1, story: 3, offer: 3 },
  community: { education: 1, opinion: 3, proof: 0, playbook: 2, story: 3, offer: 0 },
  retention: { education: 3, opinion: 0, proof: 2, playbook: 3, story: 1, offer: 1 },
};

const POSITIONING_WEIGHTS: Record<PositioningId, Partial<Weights>> = {
  specialist: { education: 1, playbook: 1 },
  challenger: { opinion: 2 },
  premium: { proof: 2 },
  accessible: { playbook: 1, story: 1 },
};

const STAGE_MIX: Record<GoalId, Record<Stage, number>> = {
  leads: { awareness: 35, consideration: 40, decision: 25 },
  authority: { awareness: 60, consideration: 30, decision: 10 },
  launch: { awareness: 45, consideration: 35, decision: 20 },
  community: { awareness: 65, consideration: 25, decision: 10 },
  retention: { awareness: 40, consideration: 45, decision: 15 },
};

const CADENCE: Record<GoalId, Record<Platform, number>> = {
  leads: { linkedin: 3, x: 4 },
  authority: { linkedin: 4, x: 5 },
  launch: { linkedin: 4, x: 5 },
  community: { linkedin: 3, x: 5 },
  retention: { linkedin: 3, x: 3 },
};

const METRICS: Record<GoalId, string[]> = {
  leads: ['Conversations started with people who fit your customer profile', 'Calls booked that mention a post', 'Resource requests per offer post'],
  authority: ['Comments from people in your target role', 'Invitations to speak, write or join a podcast', 'Saves per educational post'],
  launch: ['Replies asking for details or access', 'Clicks to the launch page', 'Posts by other people that mention the launch'],
  community: ['Repeat commenters per month', 'Profile visits from target companies', 'New followers in your target role'],
  retention: ['Customers who comment on or share your posts', 'Support questions answered with an existing post', 'Expansion conversations started by content'],
};

export const pillarKinds: PillarKind[] = ['education', 'opinion', 'proof', 'playbook', 'story', 'offer'];

const PILLARS: Record<PillarKind, { name: string; purpose: (p: CompanyProfile) => string; idea: (t: Topic) => string }> = {
  education: { name: 'Explain the problem', purpose: (p) => `Help ${p.audienceRole} understand what is going wrong and why it matters.`, idea: (t) => `Why ${t.problem}` },
  opinion: { name: 'Take a position', purpose: () => 'Say what you believe and challenge advice that does not hold up.', idea: (t) => `Myth: ${t.myth}` },
  proof: { name: 'Show the evidence', purpose: (p) => `Use real client work to show that ${p.company} can deliver.`, idea: (t) => `A client story about ${t.phrase}` },
  playbook: { name: 'Share the playbook', purpose: () => 'Give away the steps. People hire those who have already helped them.', idea: (t) => `${cap(t.phrase)} in ${t.steps.length} steps` },
  story: { name: 'Open the workshop', purpose: (p) => `Show the people, decisions and mistakes behind ${p.company}.`, idea: (t) => `What we got wrong about ${t.phrase}` },
  offer: { name: 'Invite the next step', purpose: () => 'Turn interest into a conversation with a useful, low-pressure offer.', idea: (t) => `Self-check: ${t.phrase}` },
};

const average = <K extends string>(rows: Record<K, number>[]): Record<K, number> =>
  Object.fromEntries(Object.keys(rows[0]).map((k) => [k, rows.reduce((s, r) => s + r[k as K], 0) / rows.length])) as Record<K, number>;

const POSITION_ANGLE: Record<PositioningId, (p: CompanyProfile, t: Topic) => MessagingAngle> = {
  specialist: (p) => ({ id: 'position', name: 'Depth over breadth', message: `${p.company} does one thing: it helps ${p.audienceRole} ${p.outcome}.`, useWhen: 'You are compared with a generalist.' }),
  challenger: (_, t) => ({ id: 'position', name: 'A different belief', message: `Most of the market thinks that ${t.myth}. We think ${t.truth}.`, useWhen: 'The usual approach is failing your readers.' }),
  premium: (p) => ({ id: 'position', name: 'Worth the price', message: `Cheaper options exist. The question is what it costs when they do not help you ${p.outcome}.`, useWhen: 'Price comes up early.' }),
  accessible: (p) => ({ id: 'position', name: 'Simple on purpose', message: `You should not need a specialist to ${p.outcome}.`, useWhen: 'Readers feel the topic is too complex for them.' }),
};

export const generateStrategy = (profile: CompanyProfile, topics: Topic[], seed = 1): Strategy => {
  if (topics.length === 0) throw new Error('A strategy needs at least one topic.');
  const random = createRandom(seed);
  const goalIds: GoalId[] = profile.goals.length ? profile.goals : ['authority'];
  const base = average(goalIds.map((g) => GOAL_WEIGHTS[g]));
  const weights = pillarKinds.map((kind) => ({ kind, weight: base[kind] + (POSITIONING_WEIGHTS[profile.positioning][kind] ?? 0) }));
  const chosen = weights.filter((w) => w.weight > 0).sort((a, b) => b.weight - a.weight).slice(0, 5);
  const shares = allocate(chosen.map((c) => c.weight), 20).map((n) => n * 5);

  const pillars: Pillar[] = chosen.map(({ kind }, i) => {
    const order = shuffle(topics, random);
    return {
      id: kind, kind, name: PILLARS[kind].name, purpose: PILLARS[kind].purpose(profile), share: shares[i],
      topicIds: order.map((t) => t.id), ideas: order.slice(0, 3).map((t) => ({ topicId: t.id, text: PILLARS[kind].idea(t) })),
    };
  });

  const [a, b, c, d] = Array.from({ length: 4 }, (_, i) => shuffle(topics, random)[i % topics.length]);
  const angles: MessagingAngle[] = [
    POSITION_ANGLE[profile.positioning](profile, a),
    { id: 'cost', name: 'Cost of waiting', message: `When ${b.problem}, ${b.cost}.`, useWhen: 'Readers know the problem but do not treat it as urgent.' },
    { id: 'first-step', name: 'Smallest first step', message: `You do not need a project to improve ${c.phrase}. ${c.steps[0]}.`, useWhen: 'Readers feel overwhelmed.' },
    { id: 'measure', name: 'A number to own', message: `Watch ${d.metric}: ${d.metricWhy}.`, useWhen: 'You are talking to someone with a target.' },
    { id: 'difference', name: 'What makes you different', message: `${cap(profile.differentiator)}.`, useWhen: 'Readers are already comparing options.' },
  ];

  const mix = average(goalIds.map((g) => STAGE_MIX[g]));
  const stages: Stage[] = ['awareness', 'consideration', 'decision'];
  const mixShares = allocate(stages.map((s) => mix[s]), 100);
  const cadence = average(goalIds.map((g) => CADENCE[g]));

  return {
    seed,
    statement: `For ${profile.audienceRole} at ${profile.audienceCompany}, ${profile.company} provides ${profile.offer} to help them ${profile.outcome}. Unlike the usual options, ${profile.differentiator}.`,
    pillars,
    angles,
    cadence: { linkedin: Math.round(cadence.linkedin), x: Math.round(cadence.x) },
    stageMix: { awareness: mixShares[0], consideration: mixShares[1], decision: mixShares[2] },
    metrics: goalIds.flatMap((g) => METRICS[g].slice(0, goalIds.length > 2 ? 1 : goalIds.length > 1 ? 2 : 3)),
  };
};
