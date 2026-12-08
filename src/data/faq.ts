export interface FaqItem {
  question: string;
  answer: string;
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    question: 'What are 3F Construction Agent Skills?',
    answer:
      '3F Construction Agent Skills are open-source, portable instruction bundles following the agentskills.io specification. Each skill packages domain workflows, Python helper scripts, CAD templates, and reference manuals so AI agents can reliably produce construction deliverables like 11x17 shop drawings.',
  },
  {
    question: 'How does npx skills add 3f-construction/skills work, and do I need Node.js?',
    answer:
      'The open-source skills CLI resolves owner/repo shorthand directly to GitHub (github.com/3f-construction/skills), reads skills/*/SKILL.md, and installs the selected skill into your AI agent directory. npx comes bundled with Node.js on macOS, Windows, and Linux. If you do not have Node.js—or use Claude Desktop or Claude.ai—simply download the .skill or .zip file directly from any skill page without using a terminal.',
  },
  {
    question: 'Which AI coding agents and platforms are supported?',
    answer:
      'Skills follow the cross-vendor agentskills.io standard and work with Claude Code, Claude Desktop (.skill download), OpenAI Codex, Antigravity, Cursor, Gemini CLI, OpenCode, and other compatible agents.',
  },
  {
    question: 'Do 3F Construction Agent Skills work on both Mac and Windows PC?',
    answer:
      'Installing skills via npx skills or downloading .skill/.zip archives works on macOS, Windows, and Linux. Individual skills note any desktop software prerequisites in their compatibility metadata—for example, 3fc-shop-drawings has been tested on macOS with CADCraft and documents an experimental Windows setup path.',
  },
  {
    question: 'How can AI agents discover skills automatically on skills.3fconstruction.net?',
    answer:
      'This portal exposes RFC 8615 well-known manifests at /.well-known/agent-skills/index.json (v0.2.0 with SHA-256 digests) and /.well-known/skills/index.json (v0.1.0), plus /llms.txt, /llms-full.txt, and /llms/catalog.json with open CORS headers.',
  },
];
