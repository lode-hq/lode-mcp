// LOD-354: the Antigravity plugin at the repo root (multi-provider layout: .antigravity-plugin/plugin.json shadows the
// root plugin.json; mcp_config.json and skills/ sit at the root). `agy plugin validate` can't run in CI here, so this
// checks the manifest against Antigravity's published schema (https://antigravity.google/schemas/v1/plugin.json, read
// 07-12-2026) and the Marketplace rules in https://antigravity.google/docs/build-plugins.md.
// Run from the repo root: node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const KEYS = ['$schema', 'name', 'displayName', 'description', 'version', 'disabled', 'logo', 'suggestedPrompts', 'skills', 'author', 'homepage', 'repository', 'license', 'keywords', 'extensions'];

test('LOD-354: manifest fits the Antigravity schema and the Marketplace required fields', () => {
  const m = read('.antigravity-plugin/plugin.json');
  for (const k of Object.keys(m)) assert.ok(KEYS.includes(k), `unknown key ${k} (schema has additionalProperties: false)`);
  assert.match(m.name, /^[a-z0-9]+(-[a-z0-9]+)*$/);
  for (const k of ['displayName', 'description', 'version', 'logo', 'author']) assert.ok(m[k], `Marketplace needs ${k}`);
  assert.match(m.version, /^\d+\.\d+\.\d+$/);
  assert.doesNotMatch(m.displayName, /^(Antigravity|Gemini|Claude|Cursor)|Plugin$|MCP$/);
  assert.ok(Array.isArray(m.suggestedPrompts) && m.suggestedPrompts.length <= 3 && m.suggestedPrompts.every((p) => /\S/.test(p)));
  assert.deepEqual(Object.keys(m.author).filter((k) => !['name', 'email', 'url'].includes(k)), []);
  for (const u of [m.author.url, m.homepage, m.repository]) assert.match(u, /^https:\/\//);
  assert.ok(fs.existsSync(m.logo) && /\.(svg|png|jpe?g|webp)$/.test(m.logo), 'logo is bundled');
  assert.ok(m.keywords.every((k) => k === k.toLowerCase()));
  assert.match(fs.readFileSync('LICENSE', 'utf8'), new RegExp(`^${m.license} License`), 'license matches the repo LICENSE');
});

test('LOD-354: one remote server, Streamable HTTP, no sign-in, tagged antigravity-plugin', () => {
  const c = read('mcp_config.json');
  assert.deepEqual(Object.keys(c), ['mcpServers']);
  assert.deepEqual(c.mcpServers, { lode: { serverUrl: 'https://trylode.io/mcp?src=antigravity-plugin' } });
});

test('LOD-354: every bundled skill loads (name matches its folder, description 1-1024 characters)', () => {
  const dirs = fs.readdirSync('skills').filter((d) => fs.statSync(path.join('skills', d)).isDirectory());
  assert.ok(dirs.length >= 1);
  for (const d of dirs) {
    const fm = fs.readFileSync(path.join('skills', d, 'SKILL.md'), 'utf8').split(/^---$/m)[1];
    assert.equal(fm.match(/^name: (.+)$/m)[1].trim(), d);
    const raw = fm.match(/^description: '([\s\S]*)'\s*$/m)[1].replace(/''/g, "'");
    assert.ok(raw.length >= 1 && raw.length <= 1024, `${d} description is ${raw.length} characters`);
  }
});

test('LOD-354: no root hooks.json, so the plugin runs no commands on install or use', () => {
  assert.equal(fs.existsSync('hooks.json'), false);
});

test('LOD-354: nothing under agents/ loads as an Antigravity subagent (paste-in snippets live in snippets/)', () => {
  const md = fs.readdirSync('agents').filter((f) => f.endsWith('.md'));
  assert.deepEqual(md, [], 'agents/<name>.md is a subagent path in Antigravity; snippets without frontmatter would fail validation');
  const sub = fs.readdirSync('agents').filter((d) => fs.existsSync(path.join('agents', d, 'agent.md')));
  assert.deepEqual(sub, []);
});

// LOD-354 (Paul, 09-12-2026): rules/AGENTS.md is loaded as an always-on rule whenever the plugin is enabled
// (https://antigravity.google/docs/build-plugins.md, read 09-12-2026). It carries the approved rules line (RULE in the
// skill, word for word) and nothing else: no frontmatter, and no docs/adr decision line (dropped for third-party projects).
test('LOD-354: rules/AGENTS.md is the approved rules line word for word, with no frontmatter and no decision line', async () => {
  const { RULE } = await import(path.resolve('skills/lode-integration-check/scripts/lode.mjs'));
  const text = fs.readFileSync('rules/AGENTS.md', 'utf8');
  assert.equal(text, `${RULE}\n`);
  assert.ok(!text.startsWith('---'), 'no frontmatter');
  assert.doesNotMatch(text, /docs\/adr/);
  assert.match(text, /^Before you add, recommend or install a third-party integration or SDK, or decide to build that capability yourself/);
});

test('LOD-354: the manifest version is 0.1.1 (rules/AGENTS.md added)', () => {
  assert.equal(read('.antigravity-plugin/plugin.json').version, '0.1.1');
});
