import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';

const SKILLS_DIR = path.resolve(process.cwd(), 'skills');
const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function discoverSkillDirs(skillsDir = SKILLS_DIR) {
  if (!fs.existsSync(skillsDir)) {
    return [];
  }
  return fs
    .readdirSync(skillsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b));
}

export function validateSkills(skillsDir = SKILLS_DIR) {
  const dirs = discoverSkillDirs(skillsDir);
  const errors = [];
  const warnings = [];

  for (const dirName of dirs) {
    const skillPath = path.join(skillsDir, dirName);
    const skillMdPath = path.join(skillPath, 'SKILL.md');

    if (!SLUG_REGEX.test(dirName)) {
      errors.push(
        `skills/${dirName}: Directory name must be lowercase alphanumeric with single hyphens (a-z, 0-9, -).`
      );
    }

    if (dirName.length > 64) {
      errors.push(`skills/${dirName}: Directory name exceeds 64 characters.`);
    }

    if (!fs.existsSync(skillMdPath)) {
      errors.push(`skills/${dirName}: Missing required SKILL.md file.`);
      continue;
    }

    const raw = fs.readFileSync(skillMdPath, 'utf8');
    let parsed;
    try {
      parsed = matter(raw);
    } catch (err) {
      errors.push(`skills/${dirName}/SKILL.md: Invalid YAML frontmatter (${err.message}).`);
      continue;
    }

    const data = parsed.data ?? {};
    const body = (parsed.content ?? '').trim();

    if (typeof data.name !== 'string' || !data.name.trim()) {
      errors.push(`skills/${dirName}/SKILL.md: Missing required frontmatter field "name".`);
    } else {
      if (!SLUG_REGEX.test(data.name)) {
        errors.push(
          `skills/${dirName}/SKILL.md: "name" (${data.name}) must be lowercase alphanumeric with single hyphens.`
        );
      }
      if (data.name.length > 64) {
        errors.push(`skills/${dirName}/SKILL.md: "name" exceeds 64 characters.`);
      }
      if (data.name !== dirName) {
        errors.push(
          `skills/${dirName}/SKILL.md: Frontmatter "name" (${data.name}) must exactly match directory name (${dirName}).`
        );
      }
    }

    if (typeof data.description !== 'string' || !data.description.trim()) {
      errors.push(`skills/${dirName}/SKILL.md: Missing required frontmatter field "description".`);
    } else if (data.description.length > 1024) {
      errors.push(
        `skills/${dirName}/SKILL.md: "description" exceeds 1024 characters (${data.description.length}).`
      );
    }

    if (data.compatibility !== undefined) {
      if (typeof data.compatibility !== 'string') {
        errors.push(`skills/${dirName}/SKILL.md: "compatibility" must be a string.`);
      } else if (data.compatibility.length > 500) {
        errors.push(`skills/${dirName}/SKILL.md: "compatibility" exceeds 500 characters.`);
      }
    }

    if (data.license !== undefined && typeof data.license !== 'string') {
      errors.push(`skills/${dirName}/SKILL.md: "license" must be a string.`);
    }

    if (!body) {
      errors.push(`skills/${dirName}/SKILL.md: Markdown instructions body cannot be empty.`);
    }

    const lineCount = raw.split(/\r?\n/).length;
    if (lineCount > 500) {
      warnings.push(
        `skills/${dirName}/SKILL.md: ${lineCount} lines (agentskills.io recommends keeping SKILL.md under 500 lines and offloading details to references/).`
      );
    }
  }

  return { count: dirs.length, dirs, errors, warnings };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const targetDir = process.argv[2] ? path.resolve(process.cwd(), process.argv[2]) : SKILLS_DIR;
  const result = validateSkills(targetDir);

  for (const warning of result.warnings) {
    console.warn(`⚠  ${warning}`);
  }

  if (result.errors.length > 0) {
    console.error(`✖ Skill validation failed with ${result.errors.length} error(s):`);
    for (const err of result.errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  console.log(
    `✓ Validated ${result.count} skill${result.count === 1 ? '' : 's'} in ${path.relative(process.cwd(), targetDir) || '.'}`
  );
}
