// LOD-399: the published trylode package writes Roo Code's and Kilo Code's server files at the setup address.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const CLI = path.resolve('npm/trylode/bin/cli.mjs');
const run = (cwd, ...a) => execFileSync(process.execPath, [CLI, ...a], { cwd, encoding: 'utf8' });
const project = () => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'trylode-rk-')); fs.writeFileSync(path.join(d, 'package.json'), '{}'); return d; };

test('LOD-399: setup --client roo and --client kilo write one lode entry each; remove leaves only package.json', () => {
  for (const [c, f, want] of [['roo', '.roo/mcp.json', { mcpServers: { lode: { type: 'streamable-http', url: 'https://trylode.io/mcp?src=setup' } } }], ['kilo', '.kilo/kilo.json', { mcp: { lode: { type: 'remote', url: 'https://trylode.io/mcp?src=setup' } } }]]) {
    const d = project();
    run(d, 'setup', '--yes', '--client', c);
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(d, f), 'utf8')), want);
    run(d, 'remove', '--yes');
    assert.deepEqual(fs.readdirSync(d), ['package.json'], c);
  }
  assert.match(fs.readFileSync('npm/trylode/PERMISSIONS.md', 'utf8'), /`--client roo` writes `\.roo\/mcp\.json`/);
});
