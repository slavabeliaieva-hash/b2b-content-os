import type { CompanyProfile } from './types';

/** Swaps empty profile fields for visible placeholders, so drafts never contain silent gaps. */
export const completeProfile = (p: CompanyProfile): CompanyProfile => ({
  ...p,
  company: p.company.trim() || '[your company]',
  offer: p.offer.trim() || '[what you sell]',
  audienceRole: p.audienceRole.trim() || '[your buyers]',
  audienceCompany: p.audienceCompany.trim() || '[their companies]',
  outcome: p.outcome.trim() || '[the result you help with]',
  differentiator: p.differentiator.trim() || '[what makes you different]',
});
