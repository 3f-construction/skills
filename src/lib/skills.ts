import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { Marked } from 'marked';
import { createHighlighter, type Highlighter } from 'shiki';
import { SITE } from '../data/site';

export interface SkillFileEntry {
  path: string;
  name: string;
  folder: 'root' | 'scripts' | 'references' | 'assets' | 'other';
  size: number;
  sizeLabel: string;
  rawUrl: string;
}

export interface TocHeading {
  depth: number;
  text: string;
  id: string;
}

export interface SkillRecord {
  slug: string;
  name: string;
  title: string;
  description: string;
  category: string;
  version: string;
  author: string;
  license: string;
  compatibility: string | null;
  allowedTools: string[];
  tags: string[];
  tools: string[];
  updated: string | null;
  rawMarkdown: string;
  bodyMarkdown: string;
  lineCount: number;
  wordCount: number;
  files: SkillFileEntry[];
  installGithub: string;
  installWellKnown: string;
  rawUrl: string;
  downloadUrl: string;
  skillFileUrl: string;
  githubUrl: string;
  pageUrl: string;
}

export interface RenderedSkill extends SkillRecord {
  html: string;
  toc: TocHeading[];
}

const SKILLS_DIR = path.resolve(process.cwd(), 'skills');

let highlighterPromise: Promise<Highlighter> | null = null;

function getHighlighter() {
  if (!highlighterPromise) {
    highlighterPromise = createHighlighter({
      themes: ['github-dark-default'],
      langs: [
        'bash',
        'sh',
        'shell',
        'json',
        'yaml',
        'markdown',
        'md',
        'typescript',
        'ts',
        'javascript',
        'js',
        'python',
        'py',
        'html',
        'css',
        'text',
        'plaintext',
      ],
    });
  }
  return highlighterPromise;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/<[^>]+>/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

function normalizeStringArray(val: unknown): string[] {
  if (Array.isArray(val)) {
    return val.map((v) => String(v).trim()).filter(Boolean);
  }
  if (typeof val === 'string' && val.trim()) {
    return val
      .split(/[,\s]+/)
      .map((v) => v.trim())
      .filter(Boolean);
  }
  return [];
}

function classifyFolder(relPath: string): SkillFileEntry['folder'] {
  if (!relPath.includes('/')) return 'root';
  const top = relPath.split('/')[0];
  if (top === 'scripts' || top === 'references' || top === 'assets') {
    return top;
  }
  return 'other';
}

function collectSkillFiles(slug: string, rootDir: string, currentDir = rootDir): SkillFileEntry[] {
  const files: SkillFileEntry[] = [];
  for (const entry of fs.readdirSync(currentDir, { withFileTypes: true })) {
    if (
      entry.name.startsWith('.') ||
      entry.name === 'node_modules' ||
      entry.name === '__pycache__' ||
      entry.name.endsWith('.pyc')
    ) {
      continue;
    }
    const fullPath = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectSkillFiles(slug, rootDir, fullPath));
    } else if (entry.isFile()) {
      const relPath = path.relative(rootDir, fullPath).split(path.sep).join('/');
      const size = fs.statSync(fullPath).size;
      files.push({
        path: relPath,
        name: entry.name,
        folder: classifyFolder(relPath),
        size,
        sizeLabel: formatBytes(size),
        rawUrl: `/raw/${slug}/${relPath}`,
      });
    }
  }
  return files.sort((a, b) => {
    if (a.path === 'SKILL.md') return -1;
    if (b.path === 'SKILL.md') return 1;
    return a.path.localeCompare(b.path);
  });
}

function toDisplayTitle(slug: string, metaTitle: unknown, body: string): string {
  if (typeof metaTitle === 'string' && metaTitle.trim()) {
    return metaTitle.trim();
  }
  const h1Match = body.match(/^#\s+(.+)$/m);
  if (h1Match) {
    return h1Match[1].trim();
  }
  return slug
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function getAllSkills(skillsDir = SKILLS_DIR): SkillRecord[] {
  if (!fs.existsSync(skillsDir)) {
    return [];
  }

  const dirs = fs
    .readdirSync(skillsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b));

  const skills: SkillRecord[] = [];

  for (const slug of dirs) {
    const skillRoot = path.join(skillsDir, slug);
    const skillMdPath = path.join(skillRoot, 'SKILL.md');
    if (!fs.existsSync(skillMdPath)) {
      continue;
    }

    const rawMarkdown = fs.readFileSync(skillMdPath, 'utf8');
    const parsed = matter(rawMarkdown);
    const fm = (parsed.data ?? {}) as Record<string, unknown>;
    const meta =
      typeof fm.metadata === 'object' && fm.metadata !== null
        ? (fm.metadata as Record<string, unknown>)
        : {};
    const bodyMarkdown = (parsed.content ?? '').trim();

    const files = collectSkillFiles(slug, skillRoot);
    const title = toDisplayTitle(slug, meta.title, bodyMarkdown);

    skills.push({
      slug,
      name: typeof fm.name === 'string' ? fm.name.trim() : slug,
      title,
      description: typeof fm.description === 'string' ? fm.description.trim() : '',
      category:
        typeof meta.category === 'string' && meta.category.trim()
          ? meta.category.trim()
          : 'Construction Workflows',
      version: typeof meta.version === 'string' && meta.version.trim() ? meta.version.trim() : '1.0.0',
      author: typeof meta.author === 'string' && meta.author.trim() ? meta.author.trim() : SITE.organization,
      license: typeof fm.license === 'string' && fm.license.trim() ? fm.license.trim() : 'MIT',
      compatibility:
        typeof fm.compatibility === 'string' && fm.compatibility.trim()
          ? fm.compatibility.trim()
          : null,
      allowedTools: normalizeStringArray(fm['allowed-tools']),
      tags: normalizeStringArray(meta.tags),
      tools: normalizeStringArray(meta.tools),
      updated: typeof meta.updated === 'string' && meta.updated.trim() ? meta.updated.trim() : null,
      rawMarkdown,
      bodyMarkdown,
      lineCount: rawMarkdown.split(/\r?\n/).length,
      wordCount: bodyMarkdown.split(/\s+/).filter(Boolean).length,
      files,
      installGithub: `npx skills add ${SITE.githubRepo} --skill ${slug}`,
      installWellKnown: `npx skills add ${SITE.url} --skill ${slug}`,
      rawUrl: `/raw/${slug}/SKILL.md`,
      downloadUrl: `/downloads/${slug}.zip`,
      skillFileUrl: `/downloads/${slug}.skill`,
      githubUrl: `${SITE.githubUrl}/tree/main/skills/${slug}`,
      pageUrl: `/skills/${slug}/`,
    });
  }

  return skills;
}

export async function renderSkill(skill: SkillRecord): Promise<RenderedSkill> {
  const highlighter = await getHighlighter();
  const loadedLangs = new Set(highlighter.getLoadedLanguages());
  const toc: TocHeading[] = [];
  const usedIds = new Map<string, number>();

  const uniqueId = (base: string) => {
    const clean = base || 'section';
    const count = usedIds.get(clean) ?? 0;
    usedIds.set(clean, count + 1);
    return count === 0 ? clean : `${clean}-${count}`;
  };

  // Strip the top H1 if it duplicates the page title so the skill detail hero stays crisp
  const bodyWithoutDuplicateH1 = skill.bodyMarkdown.replace(/^#\s+.+\r?\n+/, '');

  const marked = new Marked({
    gfm: true,
    breaks: false,
  });

  marked.use({
    renderer: {
      heading({ tokens, depth }) {
        const rendered = this.parser.parseInline(tokens);
        const plainText = rendered.replace(/<[^>]+>/g, '').trim();
        const id = uniqueId(slugifyHeading(plainText));
        if (depth >= 2 && depth <= 3) {
          toc.push({ depth, text: plainText, id });
        }
        return `<h${depth} id="${id}">${rendered}</h${depth}>\n`;
      },
      code({ text, lang }) {
        const normalizedLang = (lang ?? '').trim().toLowerCase();
        const targetLang = loadedLangs.has(normalizedLang) ? normalizedLang : 'plaintext';
        return highlighter.codeToHtml(text, {
          lang: targetLang,
          theme: 'github-dark-default',
        });
      },
    },
  });

  const html = await marked.parse(bodyWithoutDuplicateH1);

  return {
    ...skill,
    html,
    toc,
  };
}
