import {
  Achievement,
  Company,
  Experience,
  JobProfile,
  PersonProfile,
  Project,
  Skill,
} from './schemas';

export function renderText(
  profile: PersonProfile,
  companies: Company[],
  experiences: Experience[],
  achievements: Achievement[],
  skills: Skill[],
  projects: Project[],
  job: JobProfile,
): string {
  const byCompany = new Map(companies.map((company) => [company.id, company]));
  const byExperience = new Map(
    experiences.map((experience) => [experience.id, experience]),
  );
  const byAchievement = new Map(
    achievements.map((achievement) => [achievement.id, achievement]),
  );
  const bySkill = new Map(skills.map((skill) => [skill.id, skill]));
  const lines = [
    profile.name.toUpperCase(),
    `${profile.location} · ${profile.email}${profile.phone ? ` · ${profile.phone}` : ''}`,
    '',
    profile.approvedSummaries[0]?.text ?? '',
    '',
    'COMPETÊNCIAS',
    job.skillOrder
      .map((id) => bySkill.get(id)?.displayName)
      .filter(Boolean)
      .join(' · '),
    '',
    'EXPERIÊNCIA',
  ];

  job.selectedAchievementIds.forEach((id) => {
    const achievement = byAchievement.get(id);
    const experience = achievement && byExperience.get(achievement.experienceId);
    const company = experience && byCompany.get(experience.companyId);

    if (achievement && experience && company) {
      lines.push(
        `${experience.approvedDisplayTitles[0]?.text ?? experience.officialTitle} — ${company.name}`,
        `${experience.startDate} – ${experience.endDate ?? 'Atual'}`,
        `• ${achievement.approvedText.text}`,
        '',
      );
    }
  });

  if (job.selectedProjectIds.length) {
    lines.push('PROJETOS');
    projects
      .filter((project) => job.selectedProjectIds.includes(project.id))
      .forEach((project) => lines.push(`${project.name} — ${project.description.text}`, ''));
  }

  return `${lines.join('\n').trim()}\n`;
}

export function renderHtml(text: string): string {
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Currículo</title><style>body{font-family:Arial,sans-serif;max-width:800px;margin:40px auto;color:#172033;line-height:1.45}pre{font:inherit;white-space:pre-wrap} @media print{body{margin:18mm}}</style></head><body><pre>${text.replaceAll('&', '&amp;').replaceAll('<', '&lt;')}</pre></body></html>`;
}
