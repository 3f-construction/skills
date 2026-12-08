import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { zipSync } from 'fflate';
import matter from 'gray-matter';
import { discoverSkillDirs } from './validate-skills.mjs';

const SITE_URL = 'https://skills.3fconstruction.net';
const GITHUB_REPO = '3f-construction/skills';
const GITHUB_URL = `https://github.com/${GITHUB_REPO}`;

function sha256(buffer) {
  return `sha256:${crypto.createHash('sha256').update(buffer).digest('hex')}`;
}

function collectFilesRecursive(rootDir, currentDir = rootDir) {
  const results = [];
  for (const entry of fs.readdirSync(currentDir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules') {
      continue;
    }
    const fullPath = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFilesRecursive(rootDir, fullPath));
    } else if (entry.isFile()) {
      const relPath = path.relative(rootDir, fullPath).split(path.sep).join('/');
      results.push({ relPath, fullPath });
    }
  }
  return results.sort((a, b) => {
    if (a.relPath === 'SKILL.md') return -1;
    if (b.relPath === 'SKILL.md') return 1;
    return a.relPath.localeCompare(b.relPath);
  });
}

function toTitle(slug, frontmatter, content) {
  const metaTitle = frontmatter?.metadata?.title;
  if (typeof metaTitle === 'string' && metaTitle.trim()) {
    return metaTitle.trim();
  }
  const h1Match = content.match(/^#\s+(.+)$/m);
  if (h1Match) {
    return h1Match[1].trim();
  }
  return slug
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function normalizeStringArray(val) {
  if (Array.isArray(val)) {
    return val.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof val === 'string' && val.trim()) {
    return val
      .split(/[,\s]+/)
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

function cleanPath(targetPath) {
  fs.rmSync(targetPath, { recursive: true, force: true });
}

export function buildSkillsArtifacts({
  skillsDir = path.resolve(process.cwd(), 'skills'),
  publicDir = path.resolve(process.cwd(), 'public'),
} = {}) {
  const wellKnownDir = path.join(publicDir, '.well-known');
  const wellKnownV2Dir = path.join(wellKnownDir, 'agent-skills');
  const wellKnownV1Dir = path.join(wellKnownDir, 'skills');
  const rawDir = path.join(publicDir, 'raw');
  const downloadsDir = path.join(publicDir, 'downloads');

  // Clean previously generated artifacts so removed/renamed skills never linger
  cleanPath(wellKnownDir);
  cleanPath(rawDir);
  cleanPath(downloadsDir);
  cleanPath(path.join(publicDir, 'llms.txt'));
  cleanPath(path.join(publicDir, 'llms-full.txt'));
  cleanPath(path.join(publicDir, 'catalog.json'));

  fs.mkdirSync(wellKnownV2Dir, { recursive: true });
  fs.mkdirSync(wellKnownV1Dir, { recursive: true });
  fs.mkdirSync(rawDir, { recursive: true });
  fs.mkdirSync(downloadsDir, { recursive: true });

  const skillSlugs = discoverSkillDirs(skillsDir);
  const v2Entries = [];
  const v1Entries = [];
  const catalogSkills = [];
  const llmsFullSections = [];

  for (const slug of skillSlugs) {
    const skillRoot = path.join(skillsDir, slug);
    const files = collectFilesRecursive(skillRoot);
    const skillMdFile = files.find((f) => f.relPath === 'SKILL.md');
    if (!skillMdFile) {
      continue;
    }

    const rawSkillMd = fs.readFileSync(skillMdFile.fullPath, 'utf8');
    const skillMdBuffer = fs.readFileSync(skillMdFile.fullPath);
    const parsed = matter(rawSkillMd);
    const fm = parsed.data ?? {};
    const meta = typeof fm.metadata === 'object' && fm.metadata !== null ? fm.metadata : {};
    const title = toTitle(slug, fm, parsed.content ?? '');

    // Prepare zip entries & copy raw/well-known files
    const zipEntries = {};
    for (const file of files) {
      const buf = fs.readFileSync(file.fullPath);
      zipEntries[`${slug}/${file.relPath}`] = new Uint8Array(buf);

      for (const baseTarget of [
        path.join(rawDir, slug),
        path.join(wellKnownV1Dir, slug),
        path.join(wellKnownV2Dir, slug),
      ]) {
        const dest = path.join(baseTarget, file.relPath);
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.writeFileSync(dest, buf);
      }
    }

    // Create downloadable .zip bundle
    const zipBuffer = Buffer.from(zipSync(zipEntries, { level: 9 }));
    const zipPath = path.join(downloadsDir, `${slug}.zip`);
    fs.writeFileSync(zipPath, zipBuffer);

    const hasBundledFiles = files.length > 1;
    const skillMdDigest = sha256(skillMdBuffer);
    const archiveDigest = sha256(zipBuffer);

    // RFC 8615 Agent Skills Discovery v0.2.0 entry
    v2Entries.push({
      name: fm.name ?? slug,
      type: hasBundledFiles ? 'archive' : 'skill-md',
      description: String(fm.description ?? '').trim(),
      url: hasBundledFiles
        ? `${SITE_URL}/downloads/${slug}.zip`
        : `${SITE_URL}/.well-known/agent-skills/${slug}/SKILL.md`,
      digest: hasBundledFiles ? archiveDigest : skillMdDigest,
    });

    // Legacy v0.1.0 Well-Known Skills entry (supported by npx skills add <url>)
    v1Entries.push({
      name: fm.name ?? slug,
      description: String(fm.description ?? '').trim(),
      files: files.map((f) => f.relPath),
    });

    const tags = normalizeStringArray(meta.tags);
    const tools = normalizeStringArray(meta.tools);

    catalogSkills.push({
      slug,
      name: fm.name ?? slug,
      title,
      description: String(fm.description ?? '').trim(),
      category: typeof meta.category === 'string' && meta.category.trim() ? meta.category.trim() : 'Construction Workflows',
      version: typeof meta.version === 'string' ? meta.version.trim() : '1.0.0',
      author: typeof meta.author === 'string' ? meta.author.trim() : '3F Construction',
      license: typeof fm.license === 'string' ? fm.license.trim() : 'MIT',
      compatibility: typeof fm.compatibility === 'string' ? fm.compatibility.trim() : null,
      tags,
      tools,
      pageUrl: `${SITE_URL}/skills/${slug}/`,
      rawUrl: `${SITE_URL}/raw/${slug}/SKILL.md`,
      downloadUrl: `${SITE_URL}/downloads/${slug}.zip`,
      githubUrl: `${GITHUB_URL}/tree/main/skills/${slug}`,
      install: {
        github: `npx skills add ${GITHUB_REPO} --skill ${slug}`,
        wellKnown: `npx skills add ${SITE_URL} --skill ${slug}`,
      },
      digests: {
        skillMd: skillMdDigest,
        archive: archiveDigest,
      },
      files: files.map((f) => ({
        path: f.relPath,
        size: fs.statSync(f.fullPath).size,
        rawUrl: `${SITE_URL}/raw/${slug}/${f.relPath}`,
      })),
    });

    llmsFullSections.push(
      [
        `## ${title} (\`${slug}\`)`,
        '',
        `- Web: ${SITE_URL}/skills/${slug}/`,
        `- Raw SKILL.md: ${SITE_URL}/raw/${slug}/SKILL.md`,
        `- Download Archive: ${SITE_URL}/downloads/${slug}.zip`,
        `- Install via GitHub: \`npx skills add ${GITHUB_REPO} --skill ${slug}\``,
        `- Install via Domain: \`npx skills add ${SITE_URL} --skill ${slug}\``,
        '',
        rawSkillMd.trim(),
      ].join('\n')
    );
  }

  // Write /.well-known/agent-skills/index.json (v0.2.0)
  fs.writeFileSync(
    path.join(wellKnownV2Dir, 'index.json'),
    JSON.stringify(
      {
        $schema: 'https://schemas.agentskills.io/discovery/0.2.0/schema.json',
        skills: v2Entries,
      },
      null,
      2
    ) + '\n'
  );

  // Write /.well-known/skills/index.json (v0.1.0)
  fs.writeFileSync(
    path.join(wellKnownV1Dir, 'index.json'),
    JSON.stringify(
      {
        skills: v1Entries,
      },
      null,
      2
    ) + '\n'
  );

  // Write /catalog.json
  fs.writeFileSync(
    path.join(publicDir, 'catalog.json'),
    JSON.stringify(
      {
        name: '3F Construction Agent Skills',
        organization: '3F Construction',
        site: SITE_URL,
        parentSite: 'https://3fconstruction.net',
        repository: GITHUB_URL,
        spec: 'https://agentskills.io',
        discovery: {
          agentSkillsV2: `${SITE_URL}/.well-known/agent-skills/index.json`,
          skillsV1: `${SITE_URL}/.well-known/skills/index.json`,
          llmsTxt: `${SITE_URL}/llms.txt`,
          llmsFullTxt: `${SITE_URL}/llms-full.txt`,
        },
        skillCount: catalogSkills.length,
        skills: catalogSkills,
      },
      null,
      2
    ) + '\n'
  );

  // Write /llms.txt
  const llmsLines = [
    '# 3F Construction Agent Skills',
    '',
    '> Open Agent Skills built by 3F Construction (Chicago multifamily & adaptive reuse general contractor) for AEC workflows, shop drawings, CAD automation, and construction management.',
    '',
    '## Quick Install',
    '',
    '```bash',
    `npx skills add ${GITHUB_REPO}`,
    `# or via domain discovery:`,
    `npx skills add ${SITE_URL}`,
    '```',
    '',
    '## Machine-Readable Endpoints',
    '',
    `- [Agent Skills Discovery v0.2.0](${SITE_URL}/.well-known/agent-skills/index.json): RFC 8615 manifest with SHA-256 digests`,
    `- [Well-Known Skills Index v0.1.0](${SITE_URL}/.well-known/skills/index.json): File-manifest discovery index`,
    `- [Structured Catalog JSON](${SITE_URL}/catalog.json): Full metadata, install commands, and bundle URLs`,
    `- [Full Skills Knowledge Base](${SITE_URL}/llms-full.txt): Complete raw SKILL.md corpus`,
    `- [GitHub Repository](${GITHUB_URL}): Canonical source repository`,
    `- [3F Construction](https://3fconstruction.net): Parent company website`,
    '',
    '## Published Skills',
    '',
  ];

  if (catalogSkills.length === 0) {
    llmsLines.push(
      'No skills are published yet. First skill in development: **Shop Drawings with Cadcraft** (`cadcraft-shop-drawings`).'
    );
  } else {
    for (const s of catalogSkills) {
      llmsLines.push(`- [${s.title}](${s.rawUrl}): ${s.description}`);
    }
  }
  llmsLines.push('');

  fs.writeFileSync(path.join(publicDir, 'llms.txt'), llmsLines.join('\n'));

  // Write /llms-full.txt
  const llmsFullHeader = [
    '# 3F Construction Agent Skills — Full Corpus',
    '',
    `Source: ${GITHUB_URL}`,
    `Portal: ${SITE_URL}`,
    `Spec: https://agentskills.io`,
    '',
    '---',
    '',
  ].join('\n');

  const llmsFullBody =
    llmsFullSections.length > 0
      ? llmsFullSections.join('\n\n---\n\n')
      : 'No published skills yet. Upcoming: Shop Drawings with Cadcraft (`cadcraft-shop-drawings`).';

  fs.writeFileSync(path.join(publicDir, 'llms-full.txt'), `${llmsFullHeader}${llmsFullBody}\n`);

  return {
    skillCount: catalogSkills.length,
    slugs: catalogSkills.map((s) => s.slug),
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const result = buildSkillsArtifacts();
  console.log(
    `✓ Generated skill artifacts for ${result.skillCount} skill${result.skillCount === 1 ? '' : 's'} (.well-known, raw, downloads, catalog.json, llms.txt)`
  );
}
