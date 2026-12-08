import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { unzipSync } from 'fflate';
import { validateSkills } from './validate-skills.mjs';
import { buildSkillsArtifacts } from './build-skills-artifacts.mjs';

const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), '3f-skills-test-'));
const tmpSkills = path.join(tmpRoot, 'skills');
const tmpPublic = path.join(tmpRoot, 'public');

try {
  // 1. Test with a valid multi-file fixture skill
  const fixtureDir = path.join(tmpSkills, 'cadcraft-shop-drawings');
  fs.mkdirSync(path.join(fixtureDir, 'references'), { recursive: true });
  fs.mkdirSync(path.join(fixtureDir, 'scripts'), { recursive: true });

  fs.writeFileSync(
    path.join(fixtureDir, 'SKILL.md'),
    `---
name: cadcraft-shop-drawings
description: Create fabrication-ready shop drawings with Cadcraft. Use when preparing architectural or trade shop drawing packages.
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
  tools:
    - Cadcraft
---

# Shop Drawings with Cadcraft

## Workflow

1. Inspect project drawings.
2. Run \`scripts/check_sheet.py\`.
`
  );
  fs.writeFileSync(
    path.join(fixtureDir, 'references', 'titleblock-standards.md'),
    '# Titleblock Standards\n\nUse ANSI D (24x36) for trade shop drawings.\n'
  );
  fs.writeFileSync(
    path.join(fixtureDir, 'scripts', 'check_sheet.py'),
    'print("ok")\n'
  );

  const validResult = validateSkills(tmpSkills);
  assert.equal(validResult.errors.length, 0, `Expected 0 errors, got: ${validResult.errors.join('; ')}`);
  assert.equal(validResult.count, 1);

  const buildResult = buildSkillsArtifacts({ skillsDir: tmpSkills, publicDir: tmpPublic });
  assert.equal(buildResult.skillCount, 1);

  // Verify v0.2.0 discovery manifest
  const v2 = JSON.parse(
    fs.readFileSync(path.join(tmpPublic, '.well-known/agent-skills/index.json'), 'utf8')
  );
  assert.equal(v2.$schema, 'https://schemas.agentskills.io/discovery/0.2.0/schema.json');
  assert.equal(v2.skills.length, 1);
  assert.equal(v2.skills[0].name, 'cadcraft-shop-drawings');
  assert.equal(v2.skills[0].type, 'archive');
  assert.match(v2.skills[0].digest, /^sha256:[0-9a-f]{64}$/);

  // Verify v0.1.0 discovery manifest
  const v1 = JSON.parse(
    fs.readFileSync(path.join(tmpPublic, '.well-known/skills/index.json'), 'utf8')
  );
  assert.equal(v1.skills.length, 1);
  assert.deepEqual(v1.skills[0].files, [
    'SKILL.md',
    'references/titleblock-standards.md',
    'scripts/check_sheet.py',
  ]);

  // Verify downloadable zip archive contents
  const zipBytes = fs.readFileSync(path.join(tmpPublic, 'downloads/cadcraft-shop-drawings.zip'));
  const extracted = unzipSync(new Uint8Array(zipBytes));
  assert.ok(extracted['cadcraft-shop-drawings/SKILL.md']);
  assert.ok(extracted['cadcraft-shop-drawings/references/titleblock-standards.md']);
  assert.ok(extracted['cadcraft-shop-drawings/scripts/check_sheet.py']);

  // Verify catalog.json & llms.txt
  const catalog = JSON.parse(fs.readFileSync(path.join(tmpPublic, 'catalog.json'), 'utf8'));
  assert.equal(catalog.skillCount, 1);
  assert.equal(catalog.skills[0].title, 'Shop Drawings with Cadcraft');

  const llmsTxt = fs.readFileSync(path.join(tmpPublic, 'llms.txt'), 'utf8');
  assert.match(llmsTxt, /Shop Drawings with Cadcraft/);

  // 2. Test validation catches mismatched slug/name
  const badDir = path.join(tmpSkills, 'wrong-folder');
  fs.mkdirSync(badDir, { recursive: true });
  fs.writeFileSync(
    path.join(badDir, 'SKILL.md'),
    `---\nname: different-name\ndescription: Test mismatch\n---\nBody\n`
  );
  const invalidResult = validateSkills(tmpSkills);
  assert.ok(
    invalidResult.errors.some((e) => e.includes('must exactly match directory name')),
    'Expected slug mismatch validation error'
  );

  console.log('✓ Skill validation, zip packaging, and discovery pipeline tests passed');
} finally {
  fs.rmSync(tmpRoot, { recursive: true, force: true });
}
