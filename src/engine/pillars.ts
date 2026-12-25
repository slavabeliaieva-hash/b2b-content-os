import type { PillarKind } from './types';

export const pillarInfo: Record<PillarKind, { label: string; color: string }> = {
  education: { label: 'Education', color: 'var(--pillar-education)' },
  opinion: { label: 'Opinion', color: 'var(--pillar-opinion)' },
  proof: { label: 'Proof', color: 'var(--pillar-proof)' },
  playbook: { label: 'Playbook', color: 'var(--pillar-playbook)' },
  story: { label: 'Story', color: 'var(--pillar-story)' },
  offer: { label: 'Offer', color: 'var(--pillar-offer)' },
};
