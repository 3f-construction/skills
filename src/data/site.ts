export const SITE = {
  name: '3F Construction Skills',
  shortName: '3F Skills',
  organization: '3F Construction',
  domain: 'skills.3fconstruction.net',
  url: 'https://skills.3fconstruction.net',
  parentUrl: 'https://3fconstruction.net',
  githubOrg: '3f-construction',
  githubRepo: '3f-construction/skills',
  githubUrl: 'https://github.com/3f-construction/skills',
  description:
    'Open Agent Skills built by 3F Construction for AEC, general contracting, shop drawings, CAD automation, and construction workflows. Installable via npx skills, GitHub, or well-known discovery.',
  tagline: 'Developer’s Mindset · Contractor’s Experience · Agentic Workflows',
  address: '202 N. Justine Street, Chicago, IL 60607',
  mapsUrl: 'https://maps.google.com/?q=202+N+Justine+St+Chicago+IL+60607',
  phone: '(312) 296-4855',
  phoneHref: 'tel:+13122964855',
} as const;

export const SUPPORTED_AGENTS = [
  { name: 'Claude Code', dir: '.claude/skills/' },
  { name: 'Codex', dir: '.agents/skills/' },
  { name: 'Antigravity', dir: '.agents/skills/' },
  { name: 'Cursor', dir: '.cursor/skills/' },
  { name: 'Gemini CLI', dir: '.gemini/skills/' },
  { name: 'OpenCode', dir: '.opencode/skills/' },
] as const;
