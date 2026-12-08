export interface RoadmapSkill {
  slug: string;
  title: string;
  category: string;
  status: 'in-development' | 'planned';
  summary: string;
  tools: string[];
  highlights: string[];
}

/**
 * Upcoming skills not yet published in /skills/<slug>/SKILL.md.
 * Once a skill directory is added under /skills/<slug>/, it is automatically
 * filtered out of this list and rendered as a live installable skill.
 */
export const ROADMAP_SKILLS: RoadmapSkill[] = [];
