// LOD-354 follow-up: npx trylode setup --client antigravity (and all) writes one "lode" server into the project's
// .agents/mcp_config.json ({"serverUrl": ...}, Antigravity docs read 09-12-2026), refuses anything it can't edit safely
// (with the entry to add by hand), and remove takes out only that, keeping a .agents folder the user already had.
// Same style as tests/trylode-opencode.test.mjs. Run from the repo root: node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const CLI = path.resolve('npm/trylode/bin/cli.mjs');
const URL = 'https://trylode.io/mcp?src=setup';
const F = '.agents/mcp_config.json';
// A refusal exits 2 (cli.mjs); keep its output either way
const run = (cwd, ...args) => { try { return execFileSync(process.execPath, [CLI, ...args], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); } catch (e) { return String(e.stdout) + String(e.stderr); } };
const project = (files = {}) => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'trylode-ag-'));
  fs.writeFileSync(path.join(d, 'package.json'), '{}');
  for (const [f, t] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), t); }
  return d;
};
const read = (d, f) => fs.readFileSync(path.join(d, f), 'utf8');
const has = (d, f) => fs.existsSync(path.join(d, f));
const setup = (d, ...a) => run(d, 'setup', '--yes', '--client', 'antigravity', ...a);

test('LOD-354: creates .agents/mcp_config.json with one lode server at the setup address; a second run changes nothing', () => {
  const d = project();
  assert.match(run(d, 'setup', '--client', 'antigravity'), /\.agents\/mcp_config\.json: create it with one entry "lode" -> https:\/\/trylode\.io\/mcp\?src=setup/);
  assert.equal(has(d, '.agents'), false, 'nothing without --yes');
  setup(d);
  assert.deepEqual(JSON.parse(read(d, F)), { mcpServers: { lode: { serverUrl: URL } } });
  assert.match(read(d, 'AGENTS.md'), /lode:rules/);
  assert.ok(has(d, '.agents/skills/lode-integration-check/SKILL.md'));
  const first = read(d, F);
  assert.match(setup(d), /already set up/);
  assert.equal(read(d, F), first);
  run(d, 'remove', '--yes');
  assert.equal(has(d, '.agents'), false, 'setup made .agents and it is empty again, so it goes');
});

test('LOD-354: an existing file keeps every other server; remove gives back the same bytes and the user\'s .agents', () => {
  const before = JSON.stringify({ mcpServers: { other: { serverUrl: 'https://example.com/mcp', headers: { Authorization: 'Bearer abc' } }, local: { command: 'x', args: ['y'] } } }, null, 2) + '\n';
  const d = project({ [F]: before, '.agents/rules/mine.md': '---\ntrigger: always_on\n---\nmine\n' });
  setup(d);
  const want = JSON.parse(before); want.mcpServers.lode = { serverUrl: URL };
  assert.equal(read(d, F), JSON.stringify(want, null, 2) + '\n');
  run(d, 'remove', '--yes');
  assert.equal(read(d, F), before);
  assert.ok(has(d, '.agents/rules/mine.md'));
  const e = project(); fs.mkdirSync(path.join(e, '.agents'));
  setup(e); run(e, 'remove', '--yes');
  assert.ok(has(e, '.agents'), 'an empty .agents the user had is kept');
  assert.equal(has(e, F), false);
});

test('LOD-354: unparsable JSON, null or odd mcpServers and a foreign lode entry are refused with the entry to add by hand', () => {
  for (const t of ['{ // c\n "mcpServers": {} }', '{"mcpServers": null}', '{"mcpServers": []}', '[]']) {
    const d = project({ [F]: t });
    const out = setup(d);
    assert.equal(read(d, F), t, t);
    assert.match(out, /Add this entry by hand under "mcpServers": "lode": \{"serverUrl":"https:\/\/trylode\.io\/mcp\?src=setup"\}/, t);
  }
  const foreign = JSON.stringify({ mcpServers: { lode: { serverUrl: 'https://my-own.example/mcp' } } });
  const d = project({ [F]: foreign, '.claude/lode-init.json': JSON.stringify({ added: [{ file: F, created: true, dir_created: true }], skill_files: {} }) });
  setup(d);
  assert.equal(read(d, F), foreign);
  assert.match(run(d, 'remove', '--yes'), /isn't the one lode init adds/);
  assert.equal(read(d, F), foreign, 'a planted note never makes remove take a lode entry at another address');
});

test('LOD-354: --client antigravity writes no other client\'s server file; all includes Antigravity', () => {
  const d = project();
  setup(d);
  for (const f of ['.mcp.json', '.cursor/mcp.json', '.vscode/mcp.json', '.gemini/settings.json', '.codex/config.toml', 'opencode.json', 'CLAUDE.md', 'GEMINI.md']) assert.equal(has(d, f), false, f);
  const a = project(); run(a, 'setup', '--yes');
  assert.deepEqual(JSON.parse(read(a, F)).mcpServers.lode, { serverUrl: URL });
  const c = project(); run(c, 'setup', '--yes', '--client', 'opencode');
  assert.equal(has(c, F), false);
});

test('LOD-354 hostile project: a linked .agents or mcp_config.json is refused, never followed', () => {
  const outside = fs.mkdtempSync(path.join(os.tmpdir(), 'trylode-ag-out-'));
  const d = project(); fs.symlinkSync(outside, path.join(d, '.agents'));
  assert.match(setup(d), /\.agents\/mcp_config\.json: it or a folder above it is a link/);
  assert.deepEqual(fs.readdirSync(outside), []);
  const target = path.join(outside, 'cfg.json'); fs.writeFileSync(target, '{}');
  const e = project(); fs.mkdirSync(path.join(e, '.agents')); fs.symlinkSync(target, path.join(e, F));
  assert.match(setup(e), /\.agents\/mcp_config\.json: it or a folder above it is a link/);
  assert.equal(fs.readFileSync(target, 'utf8'), '{}');
});

test('LOD-354: PERMISSIONS and USAGE name the Antigravity file, key and client', () => {
  const p = fs.readFileSync('npm/trylode/PERMISSIONS.md', 'utf8');
  assert.match(p, /`\.agents\/mcp_config\.json`: one `"lode"` server entry under `"mcpServers"`, `\{"serverUrl": "https:\/\/trylode\.io\/mcp\?src=setup"\}`/);
  assert.match(p, /`--client antigravity` writes `\.agents\/mcp_config\.json` and `AGENTS\.md`/);
  assert.match(read(path.resolve('.'), 'npm/trylode/bin/cli.mjs'), /--client claude\|cursor\|vscode\|gemini\|codex\|opencode\|antigravity\|(?:roo\|kilo\|(?:zed\|)?)?all/);
  // --client antigravity shipped in 0.8.0; later versions keep it (LOD-278 raised it to 0.8.1)
  const [maj, min] = JSON.parse(read(path.resolve('.'), 'npm/trylode/package.json')).version.split('.').map(Number);
  assert.ok(maj > 0 || min >= 8);
});
