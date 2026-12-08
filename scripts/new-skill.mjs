import fs from 'node:fs';
import path from 'node:path';

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const slug = process.argv[2]?.trim();

if (!slug) {
  console.error('Usage: npm run new:skill -- <skill-slug>');
  console.error('Example: npm run new:skill -- cadcraft-shop-drawings');
  process.exit(1);
}

if (!SLUG_REGEX.test(slug) || slug.length > 64) {
  console.error(
    `Invalid skill slug "${slug}". Use lowercase letters, numbers, and single hyphens (max 64 chars).`
  );
  process.exit(1);
}

const targetDir = path.resolve(process.cwd(), 'skills', slug);
if (fs.existsSync(targetDir)) {
  console.error(`Skill directory already exists: skills/${slug}`);
  process.exit(1);
}

const title = slug
  .split('-')
  .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
  .join(' ');

const template = `---
name: ${slug}
description: Describe what this skill does and when an AI agent should activate it.
license: MIT
compatibility: Works with Claude Code, Codex, Antigravity, Cursor, and Gemini CLI.
metadata:
  title: "${title}"
  author: "3F Construction"
  version: "1.0.0"
  category: "Construction Workflows"
  tags:
    - aec
    - construction
  tools: []
---

# ${title}

## When to Use This Skill

Activate this skill when the user asks to...

## Prerequisites

- List any required CLI tools, MCP servers, or input files.

## Workflow

1. Step one...
2. Step two...
3. Step three...

## Quality Checklist

- [ ] Verify outputs against project specifications.
- [ ] Confirm dimensions, notes, and deliverable formats.
`;

fs.mkdirSync(targetDir, { recursive: true });
fs.writeFileSync(path.join(targetDir, 'SKILL.md'), template);

console.log(`✓ Created skills/${slug}/SKILL.md`);
console.log('Optional subdirectories you can add:');
console.log(`  - skills/${slug}/references/  (detailed reference docs loaded on demand)`);
console.log(`  - skills/${slug}/scripts/     (deterministic helper scripts)`);
console.log(`  - skills/${slug}/assets/      (templates, schemas, sample files)`);
console.log('Run "npm run validate:skills" to verify frontmatter compliance.');
