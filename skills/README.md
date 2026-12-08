# 3F Construction Skills Directory

Each subdirectory here is a standalone [Agent Skill](https://agentskills.io) that is automatically:

1. **Installable via CLI** (`npx skills add 3f-construction/skills`)
2. **Published to `skills.3fconstruction.net`** (catalog card, detail page, file browser, `.zip` download)
3. **Exposed to AI discovery endpoints** (`/.well-known/agent-skills/index.json`, `/.well-known/skills/index.json`, `/catalog.json`, `/llms.txt`, `/llms-full.txt`)

## Directory Layout

```text
skills/
└── <skill-slug>/
    ├── SKILL.md       # Required: YAML frontmatter + concise agent instructions (<500 lines)
    ├── references/    # Optional: deep reference docs loaded on demand
    ├── scripts/       # Optional: helper scripts (Python, Node, Bash)
    └── assets/        # Optional: templates, title blocks, schemas, sample files
```

## Quick Start: Scaffold a New Skill

```bash
npm run new:skill -- cadcraft-shop-drawings
npm run validate:skills
npm run dev
```

## Required `SKILL.md` Frontmatter

```yaml
---
name: cadcraft-shop-drawings
description: Clear explanation of what the skill does and when an agent should trigger it.
license: MIT
compatibility: Works with Claude Code, Codex, Antigravity, Cursor, and Gemini CLI.
metadata:
  title: "Shop Drawings with Cadcraft"
  author: "3F Construction"
  version: "1.0.0"
  category: "CAD & Shop Drawings"
  tags:
    - shop-drawings
    - cadcraft
    - cad
  tools:
    - Cadcraft
---
```
