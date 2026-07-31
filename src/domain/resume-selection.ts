import {
  AlexandriaEditorialVariants,
  EditorialVariant,
  ResumeProfile,
} from './schemas.ts';

export type ScoredVariant = {
  variant: EditorialVariant;
  score: number;
};

export function selectResumeVariants(
  profile: ResumeProfile,
  editorialData: AlexandriaEditorialVariants,
  pinnedVariantIds: string[] = [],
): ScoredVariant[] {
  const eligible = editorialData.variants.filter(
    (variant) => variant.review.editorialStatus === 'approved' && variant.review.visibility === 'public',
  );
  const preferredTags = new Set(profile.preferredProfileTags);
  const preferredSkills = new Set(profile.preferredSkillIds);
  const scored = eligible.map((variant, index) => ({
    variant,
    index,
    score: variant.profileTags.reduce((score, tag) => score + (preferredTags.has(tag) ? 3 : 0), 0)
      + variant.skillIds.reduce((score, skillId) => score + (preferredSkills.has(skillId) ? 2 : 0), 0)
      + (variant.metricIds.length ? 1 : 0),
  }));
  const pinned = pinnedVariantIds
    .map((id) => scored.find((item) => item.variant.id === id))
    .filter((item): item is (typeof scored)[number] => Boolean(item));
  const pinnedIds = new Set(pinned.map((item) => item.variant.id));
  const remaining = scored
    .filter((item) => !pinnedIds.has(item.variant.id))
    .sort((left, right) => right.score - left.score || left.index - right.index);
  const selected: typeof scored = [];
  const max = Math.min(profile.maxBulletsPerExperience, profile.maxTotalBullets);
  for (const item of [...pinned, ...remaining]) {
    if (selected.length >= max) break;
    selected.push(item);
  }
  return selected.map(({ variant, score }) => ({ variant, score }));
}
