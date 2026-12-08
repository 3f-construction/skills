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
 * filtered out of the roadmap list and rendered as a live installable skill.
 */
export const ROADMAP_SKILLS: RoadmapSkill[] = [
  {
    slug: 'cadcraft-shop-drawings',
    title: 'Shop Drawings with Cadcraft',
    category: 'CAD & Shop Drawings',
    status: 'in-development',
    summary:
      'Generate fabrication-ready architectural and trade shop drawings using Cadcraft with standardized title blocks, dimensioning conventions, sheet callouts, and QA checklists.',
    tools: ['Cadcraft', 'DXF / DWG', 'PDF Submittals'],
    highlights: [
      'Structured shop drawing package layout & sheet numbering',
      'Automated Cadcraft geometry and annotation workflows',
      'Submittal QA checklist for dimensions, tolerances, and notes',
    ],
  },
];
