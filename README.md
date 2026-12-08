# 3F Construction Agent Skills (`skills.3fconstruction.net`)

Open-source [Agent Skills](https://agentskills.io) repository and Astro documentation portal for **3F Construction** (`github.com/3f-construction/skills`).

## Architecture: Single Source of Truth

All skills live in [`skills/`](./skills/) following the open `agentskills.io` folder structure. The Astro site at the repository root reads directly from `skills/` at build time—zero duplicated content.

```text
.
├── skills/                         # Canonical Agent Skills (discovered by npx skills add)
│   └── <skill-slug>/
│       ├── SKILL.md                # Required: YAML frontmatter + agent instructions
│       ├── references/             # Optional: deep specs/checklists loaded on demand
│       ├── scripts/                # Optional: deterministic helper scripts
│       └── assets/                 # Optional: templates, schemas, title blocks
├── src/                            # Astro + Tailwind CSS v4 site (matches 3fconstruction.net)
├── scripts/
│   ├── validate-skills.mjs         # Validates frontmatter & folder naming rules
│   ├── build-skills-artifacts.mjs  # Generates .well-known, raw/, downloads/*.zip, catalog.json, llms*.txt
│   ├── new-skill.mjs               # Scaffolds a spec-compliant skill directory
│   └── test-pipeline.mjs           # End-to-end validation & packaging test
├── public/
│   ├── brand/                      # 3F Construction brand logos
│   ├── _headers                    # Cloudflare security, CORS, and content-type headers
│   └── robots.txt
└── wrangler.jsonc                  # Cloudflare Workers Static Assets configuration
```

## Installing Skills

```bash
# Install interactively from GitHub
npx skills add 3f-construction/skills

# Install a specific skill
npx skills add 3f-construction/skills --skill <skill-slug>

# Or install directly via domain discovery
npx skills add https://skills.3fconstruction.net
```

## Local Development

```bash
npm install
npm run new:skill -- cadcraft-shop-drawings   # Scaffold a new skill
npm run validate:skills                       # Validate SKILL.md frontmatter
npm run dev                                   # Start local Astro dev server
npm run build                                 # Validate + generate artifacts + build static site
```

## Deploying to Cloudflare (`skills.3fconstruction.net`)

This project outputs a pure static site to `dist/` and works with either **Cloudflare Workers Static Assets** or **Cloudflare Pages**:

- **Build command:** `npm run build`
- **Output directory:** `dist`
- **Custom domain:** `skills.3fconstruction.net`

Every build automatically publishes:
- Human-readable portal & skill detail pages (`/`, `/skills/<slug>/`, `/docs/`, `/contribute/`)
- RFC 8615 Agent Skills Discovery v0.2.0 (`/.well-known/agent-skills/index.json` with SHA-256 digests)
- Well-Known Skills Index v0.1.0 (`/.well-known/skills/index.json`)
- Downloadable skill bundles (`/downloads/<slug>.zip`) and raw files (`/raw/<slug>/...`)
- LLM discovery feeds (`/llms.txt`, `/llms-full.txt`, `/catalog.json`, `/sitemap-index.xml`)
