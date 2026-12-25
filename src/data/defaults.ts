import type { BrandVoice, CompanyProfile } from '../engine/types';

export const defaultVoice: BrandVoice = {
  traits: ['Clear', 'Practical', 'Honest'],
  formality: 50,
  energy: 40,
  directness: 65,
  pronoun: 'we',
  emoji: 'none',
  maxHashtags: 2,
  vocabulary: [
    { avoid: 'leverage', use: 'use' },
    { avoid: 'utilize', use: 'use' },
  ],
  banned: ['game-changer', 'synergy', 'revolutionary', 'cutting-edge'],
  principles: ['Teach before you sell.', 'Use one concrete example instead of three adjectives.', 'Never publish a number you cannot back up.'],
};

export const blankProfile: CompanyProfile = {
  company: '', industryId: 'saas', offer: '', audienceRole: '', audienceCompany: '', outcome: '', differentiator: '',
  goals: ['leads', 'authority'], positioning: 'specialist',
};
