import {
  Achievement,
  Company,
  Experience,
  JobProfile,
  PersonProfile,
  Project,
  Skill,
} from './schemas';

export type Severity = 'error' | 'warning' | 'info';
export type ValidationResult = {
  severity: Severity;
  code: string;
  message: string;
};

const contains = (value: string, term: string) =>
  value.toLocaleLowerCase('pt-BR').includes(term.toLocaleLowerCase('pt-BR'));

export function validateResume(
  profile: PersonProfile,
  companies: Company[],
  experiences: Experience[],
  achievements: Achievement[],
  skills: Skill[],
  projects: Project[],
  job: JobProfile,
): ValidationResult[] {
  const results: ValidationResult[] = [];
  const fail = (severity: Severity, code: string, message: string) =>
    results.push({ severity, code, message });
  const companyIds = new Set(companies.map((company) => company.id));
  const experienceIds = new Set(experiences.map((experience) => experience.id));
  const achievementMap = new Map(
    achievements.map((achievement) => [achievement.id, achievement]),
  );
  const skillMap = new Map(skills.map((skill) => [skill.id, skill]));
  const projectIds = new Set(projects.map((project) => project.id));

  job.selectedAchievementIds.forEach((id) => {
    const achievement = achievementMap.get(id);
    if (!achievement) fail('error', 'unknown-achievement', `Realização inexistente: ${id}.`);
    else if (!achievement.approvedText.verified)
      fail('error', 'unverified-achievement', `Realização não verificada: ${id}.`);
  });
  job.selectedProjectIds.forEach((id) => {
    if (!projectIds.has(id)) fail('error', 'unknown-project', `Projeto inexistente: ${id}.`);
  });
  job.skillOrder.forEach((id) => {
    const skill = skillMap.get(id);
    if (!skill) fail('error', 'unknown-skill', `Competência inexistente: ${id}.`);
    else if (!skill.evidence.achievementIds.length && !skill.evidence.global)
      fail('error', 'unsupported-skill', `Competência sem evidência: ${skill.displayName}.`);
  });
  experiences.forEach((experience) => {
    if (!companyIds.has(experience.companyId))
      fail('error', 'unknown-company', `Empresa inexistente: ${experience.companyId}.`);
  });
  achievements.forEach((achievement) => {
    if (!experienceIds.has(achievement.experienceId))
      fail('error', 'unknown-experience', `Experiência inexistente: ${achievement.experienceId}.`);
  });

  const text = [
    profile.name,
    profile.approvedSummaries[0]?.text ?? '',
    ...job.selectedAchievementIds.map((id) => achievementMap.get(id)?.approvedText.text ?? ''),
    ...job.skillOrder.map((id) => skillMap.get(id)?.displayName ?? ''),
  ].join(' ');
  job.requiredKeywords
    .filter((keyword) => !contains(text, keyword))
    .forEach((keyword) =>
      fail('warning', 'missing-keyword', `Palavra-chave obrigatória sem evidência textual: ${keyword}.`),
    );
  job.forbiddenKeywords
    .filter((keyword) => contains(text, keyword))
    .forEach((keyword) =>
      fail('error', 'forbidden-term', `Termo proibido encontrado: ${keyword}.`),
    );
  fail('info', 'deterministic-content', 'O conteúdo é composto apenas por textos aprovados da base.');
  return results;
}
