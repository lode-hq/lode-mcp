// LOD-412: the published trylode package writes Zed's project settings at the setup address.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const CLI = path.resolve('npm/trylode/bin/cli.mjs');
const run = (cwd, ...a) => execFileSync(process.execPath, [CLI, ...a], { cwd, encoding: 'utf8' });
const project = () => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'trylode-zed-')); fs.writeFileSync(path.join(d, 'package.json'), '{}'); return d; };

test('LOD-412: setup --client zed writes one lode entry in .zed/settings.json and says to trust the project; remove leaves only package.json', () => {
  const d = project();
  assert.match(run(d, 'setup', '--yes', '--client', 'zed'), /Zed: trust this project/);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(d, '.zed/settings.json'), 'utf8')), { context_servers: { lode: { url: 'https://trylode.io/mcp?src=setup' } } });
  run(d, 'remove', '--yes');
  assert.deepEqual(fs.readdirSync(d), ['package.json']);
  assert.match(fs.readFileSync('npm/trylode/PERMISSIONS.md', 'utf8'), /`--client zed` writes `\.zed\/settings\.json`/);
});
