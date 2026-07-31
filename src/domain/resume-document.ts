import {
  AlexandriaEditorialVariants,
  AlexandriaEnrichment,
  ResumeBase,
  ResumeDocument,
  ResumeProfile,
  ResumeVersion,
} from './schemas.ts';
import { selectResumeVariants } from './resume-selection.ts';

export function buildResumeDocument(
  resume: ResumeBase,
  enrichment: AlexandriaEnrichment,
  editorialData: AlexandriaEditorialVariants,
  profile: ResumeProfile,
  version: ResumeVersion,
  selectedAchievementIds?: string[],
  company?: string,
  headlineOverride?: string,
  summaryOverride?: string,
  hiddenExperienceIds: string[] = [],
): ResumeDocument {
  const selected = selectResumeVariants(profile, editorialData, version.selectedVariantIds)
    .filter(({ variant }) => version.selectedVariantIds.includes(variant.id));
  const selectedByExperience = new Map([[editorialData.experienceId, selected.map(({ variant }) => variant.text)]]);
  const companies = new Map(resume.companies.map((company) => [company.id, company]));
  const experiences = [...resume.experiences].sort((left, right) => right.startDate.localeCompare(left.startDate));
  const hidden = new Set(hiddenExperienceIds);
  const documentExperiences = experiences.filter((experience) => !hidden.has(experience.id)).map((experience) => {
    const company = companies.get(experience.companyId);
    const variantBullets = selectedByExperience.get(experience.id);
    const factualIds = selectedAchievementIds ? new Set(selectedAchievementIds) : undefined;
    const bullets = variantBullets ?? resume.achievements
      .filter((achievement) => achievement.experienceId === experience.id && (factualIds === undefined || factualIds.has(achievement.id)))
      .map((achievement) => achievement.approvedText.text);
    return {
      experienceId: experience.id,
      companyName: company?.name ?? '',
      title: experience.approvedDisplayTitles[0]?.text ?? experience.officialTitle,
      startDate: experience.startDate,
      endDate: experience.endDate,
      bullets,
    };
  });
  const selectedSkills = new Set(version.selectedSkillIds);
  return {
    personalInfo: {
      name: resume.profile.name,
      location: resume.profile.location,
      email: resume.profile.email,
      ...(resume.profile.phone ? { phone: resume.profile.phone } : {}),
      links: resume.profile.links,
    },
    headline: headlineOverride ?? version.targetRole,
    summary: summaryOverride ?? resume.profile.approvedSummaries[0]?.text ?? '',
    experiences: documentExperiences,
    skills: resume.skills.filter((skill) => selectedSkills.has(skill.id)).map((skill) => skill.displayName),
    projects: resume.projects.filter((project) => version.selectedProjectIds.includes(project.id)),
    education: resume.education.filter((item) => version.selectedEducationIds.includes(item.id)),
    languages: resume.languages.filter((item) => version.selectedLanguageIds.includes(item.id)),
  };
}
