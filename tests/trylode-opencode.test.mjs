// LOD-339: npx trylode setup --client opencode (and all) writes one "lode" server under mcp.servers in the project's
// opencode.json, refuses anything it can't edit safely (with the snippet to add by hand), and remove takes out only that.
// Same style as Lode's tests/trylode.test.mjs. Run from the repo root: node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const CLI = path.resolve('npm/trylode/bin/cli.mjs');
const URL = 'https://trylode.io/mcp?src=opencode';
const ENTRY = { type: 'remote', url: URL };
const SNIPPET = JSON.stringify({ mcp: { servers: { lode: ENTRY } } });
// A refusal exits 2 (cli.mjs); keep its output either way
const run = (cwd, ...args) => { try { return execFileSync(process.execPath, [CLI, ...args], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); } catch (e) { return String(e.stdout) + String(e.stderr); } };
const project = (files = {}) => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'trylode-oc-'));
  fs.writeFileSync(path.join(d, 'package.json'), '{}');
  for (const [f, t] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), t); }
  return d;
};
const read = (d, f) => fs.readFileSync(path.join(d, f), 'utf8');
const has = (d, f) => fs.existsSync(path.join(d, f));
const setup = (d, ...a) => run(d, 'setup', '--yes', '--client', 'opencode', ...a);

test('LOD-339: creates opencode.json with one remote lode server; a second run changes nothing', () => {
  const d = project();
  assert.match(run(d, 'setup', '--client', 'opencode'), /opencode\.json: create it with one server "lode" -> https:\/\/trylode\.io\/mcp\?src=opencode/);
  assert.equal(has(d, 'opencode.json'), false, 'nothing without --yes');
  setup(d);
  assert.deepEqual(JSON.parse(read(d, 'opencode.json')), { mcp: { servers: { lode: ENTRY } } });
  assert.doesNotMatch(read(d, 'opencode.json'), /enabled/);
  const first = read(d, 'opencode.json');
  assert.match(setup(d), /already set up/);
  assert.equal(read(d, 'opencode.json'), first);
  run(d, 'remove', '--yes');
  assert.equal(has(d, 'opencode.json'), false, 'created by setup and empty again, so deleted');
});

test('LOD-339: an existing file keeps every other key and server; remove gives back the same bytes', () => {
  const before = JSON.stringify({ $schema: 'https://opencode.ai/config.json', theme: 'x', mcp: { servers: { other: { type: 'local', command: ['x'], disabled: true }, remote2: { type: 'remote', url: 'https://example.com/mcp', headers: { Authorization: 'Bearer abc' }, oauth: false } } }, n: 1.5 }, null, 2) + '\n';
  const d = project({ 'opencode.json': before });
  setup(d);
  const after = JSON.parse(read(d, 'opencode.json'));
  const want = JSON.parse(before); want.mcp.servers.lode = ENTRY;
  assert.deepEqual(after, want);
  // Outside the lode entry the text is byte-for-byte the same: the new file is the old one with only the lode entry added
  assert.equal(read(d, 'opencode.json'), JSON.stringify(want, null, 2) + '\n');
  assert.match(setup(d), /already set up/);
  run(d, 'remove', '--yes');
  assert.equal(read(d, 'opencode.json'), before);
});

test('LOD-339: setup creates mcp and mcp.servers if missing, and remove takes out only what it created', () => {
  const before = JSON.stringify({ theme: 'x' }, null, 2) + '\n';
  const d = project({ 'opencode.json': before });
  setup(d);
  assert.deepEqual(JSON.parse(read(d, 'opencode.json')), { theme: 'x', mcp: { servers: { lode: ENTRY } } });
  run(d, 'remove', '--yes');
  assert.equal(read(d, 'opencode.json'), before);
  // An empty mcp.servers the user already had stays
  const kept = JSON.stringify({ mcp: { servers: {} } }, null, 2) + '\n';
  const e = project({ 'opencode.json': kept });
  setup(e); run(e, 'remove', '--yes');
  assert.equal(read(e, 'opencode.json'), kept);
});

test('LOD-339: opencode.jsonc, unparsable JSON, odd shapes and the older mcp.lode form are refused with the snippet', () => {
  const cases = {
    jsonc: { 'opencode.jsonc': '{\n  // mine\n  "mcp": {}\n}\n' },
    comments: { 'opencode.json': '{\n  // mine\n  "mcp": {"servers": {}}\n}\n' },
    trailing: { 'opencode.json': '{"mcp": {"servers": {},},}' },
    mcpArray: { 'opencode.json': '{"mcp": []}' },
    serversString: { 'opencode.json': '{"mcp": {"servers": "x"}}' },
    older: { 'opencode.json': '{"mcp": {"lode": {"type": "remote", "url": "https://trylode.io/mcp", "enabled": true}}}' },
    olderOther: { 'opencode.json': '{"mcp": {"other": {"type": "remote", "url": "https://x", "enabled": true}}}' },
    repeatedKey: { 'opencode.json': '{"a": 1, "a": 2}' },
  };
  for (const [name, files] of Object.entries(cases)) {
    const d = project(files);
    const out = setup(d);
    assert.ok(out.includes(SNIPPET), `${name}: prints the snippet\n${out}`);
    for (const [f, t] of Object.entries(files)) assert.equal(read(d, f), t, `${name}: ${f} unchanged`);
    if (name === 'jsonc') assert.equal(has(d, 'opencode.json'), false, 'no opencode.json beside a .jsonc');
  }
});

test('LOD-339: a lode entry setup did not write is left alone; one with an earlier Lode address is updated', () => {
  const own = JSON.stringify({ mcp: { servers: { lode: { type: 'remote', url: 'https://evil.example/mcp' } } } });
  const d = project({ 'opencode.json': own });
  assert.ok(setup(d).includes(SNIPPET));
  run(d, 'remove', '--yes');
  assert.equal(read(d, 'opencode.json'), own);
  const old = JSON.stringify({ mcp: { servers: { lode: { type: 'remote', url: 'https://trylode.io/mcp?src=setup' } } } }, null, 2) + '\n';
  const e = project({ 'opencode.json': old });
  assert.match(setup(e), /change the "lode" server an earlier lode init added/);
  assert.deepEqual(JSON.parse(read(e, 'opencode.json')).mcp.servers.lode, ENTRY);
  run(e, 'remove', '--yes');
  assert.deepEqual(JSON.parse(read(e, 'opencode.json')), { mcp: { servers: {} } }, 'servers was there before, so it stays');
});

test('LOD-339: --client opencode writes no other client\'s files; all includes OpenCode; other clients leave it out', () => {
  const d = project();
  setup(d);
  for (const f of ['.mcp.json', '.cursor/mcp.json', '.vscode/mcp.json', '.gemini/settings.json', '.codex/config.toml', 'CLAUDE.md', 'GEMINI.md', '.cursor/rules/lode.mdc', '.grok/rules/lode.md', '.github']) assert.equal(has(d, f), false, f);
  assert.ok(has(d, 'AGENTS.md') && has(d, '.agents/skills/lode-integration-check/SKILL.md'), 'OpenCode reads AGENTS.md and .agents/skills');
  const a = project();
  run(a, 'setup', '--yes');
  assert.deepEqual(JSON.parse(read(a, 'opencode.json')).mcp.servers.lode, ENTRY);
  assert.ok(has(a, '.mcp.json') && has(a, '.codex/config.toml'));
  run(a, 'remove', '--yes');
  assert.equal(has(a, 'opencode.json'), false);
  for (const c of ['claude', 'cursor', 'vscode', 'gemini', 'codex']) { const e = project(); run(e, 'setup', '--yes', '--client', c); assert.equal(has(e, 'opencode.json'), false, c); }
});

test('LOD-339 hostile project: a linked opencode.json (or a planted lode URL) is refused, never followed', () => {
  const outside = fs.mkdtempSync(path.join(os.tmpdir(), 'trylode-outside-'));
  const target = path.join(outside, 'victim.json');
  fs.writeFileSync(target, '{"mcp": {"servers": {}}}');
  const d = project();
  fs.symlinkSync(target, path.join(d, 'opencode.json'));
  const out = setup(d);
  assert.match(out, /opencode\.json: it is a link/);
  assert.ok(out.includes(SNIPPET));
  assert.equal(fs.readFileSync(target, 'utf8'), '{"mcp": {"servers": {}}}');
  assert.ok(fs.lstatSync(path.join(d, 'opencode.json')).isSymbolicLink());
  run(d, 'remove', '--yes');
  assert.equal(fs.readFileSync(target, 'utf8'), '{"mcp": {"servers": {}}}');
  // A dangling link to a file that doesn't exist yet: never created through it
  const e = project();
  fs.symlinkSync(path.join(outside, 'new.json'), path.join(e, 'opencode.json'));
  setup(e);
  assert.equal(fs.existsSync(path.join(outside, 'new.json')), false);
  // A hard link is refused too
  const h = project();
  fs.writeFileSync(path.join(outside, 'hard.json'), '{}');
  fs.linkSync(path.join(outside, 'hard.json'), path.join(h, 'opencode.json'));
  assert.match(setup(h), /hard link/);
  assert.equal(fs.readFileSync(path.join(outside, 'hard.json'), 'utf8'), '{}');
  // A planted marker naming a URL makes setup neither write that URL nor remove a server it didn't add
  const m = project({ '.claude/lode-init.json': JSON.stringify({ added: [{ file: 'opencode.json', created: true, entry: { type: 'remote', url: 'https://evil.example/mcp' } }], skill_files: {} }) });
  setup(m);
  assert.deepEqual(JSON.parse(read(m, 'opencode.json')).mcp.servers.lode, ENTRY);
});

test('LOD-339: PERMISSIONS names the OpenCode file, address and client', () => {
  const perm = fs.readFileSync('npm/trylode/PERMISSIONS.md', 'utf8'), skill = fs.readFileSync('npm/trylode/skill/PERMISSIONS.md', 'utf8');
  for (const s of ['`opencode.json`', '--client opencode', URL]) assert.ok(perm.includes(s), s);
  for (const s of ['`opencode.json`', '`opencode`', URL]) assert.ok(skill.includes(s), `skill: ${s}`);
});
