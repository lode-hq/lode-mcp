#!/usr/bin/env node
// npx trylode setup (LOD-248, Paul approved 01-12-2026): puts Lode into this project for the coding agents that read it.
// It is the Lode Integration Check skill's reviewed `init`, packaged: it writes Lode's MCP server (address tagged
// ?src=setup), the rules line (CLAUDE.md, AGENTS.md if present, .cursor/rules/lode.mdc) and the skill, shows the plan
// first and writes only with --yes. It sends nothing to Lode. `npx trylode remove --yes` undoes only what it added.
// No dependencies, no install scripts. See PERMISSIONS.md.
import { main } from '../skill/scripts/lode.mjs';

const USAGE = `Usage:
  npx trylode setup [--yes] [--client claude|cursor|all] [--no-rules]
      Shows what it would add to this project, and adds it with --yes:
        .mcp.json and .cursor/mcp.json: one "lode" server entry (other entries unchanged)
        CLAUDE.md, AGENTS.md (only if present), .cursor/rules/lode.mdc: the Lode rules line
        .claude/skills/lode-integration-check/: the Lode Integration Check skill
  npx trylode remove [--yes]
      Takes out only what setup (or the skill's init) added.

Nothing is sent to Lode by setup or remove. More: https://trylode.io/agents/`;

const argv = process.argv.slice(2);
const cmd = argv[0];
// Only these flags are passed on; anything else is ignored.
const flags = [];
for (let i = 1; i < argv.length; i++) {
  const a = argv[i];
  if (a === '--yes' || a === '--no-rules') flags.push(a);
  else if (a === '--client' && ['claude', 'cursor', 'all'].includes(argv[i + 1])) { flags.push(a, argv[i + 1]); i++; }
}

let args = null;
if (cmd === 'setup') args = ['init', '--src', 'setup', ...flags];
else if (cmd === 'remove') args = ['init', '--remove', '--src', 'setup', ...flags.filter((f) => f === '--yes')];

if (!args) { console.log(USAGE); process.exit(cmd && !['help', '--help', '-h'].includes(cmd) ? 1 : 0); }
try {
  const out = await main(args);
  const text = String(out);
  console.log(text);
  // A refusal (nothing changed because a file looked wrong) exits 2, so a script calling setup notices.
  if (!/^(Done|Removed):|would (change|write) these files|already set up|Nothing to remove/.test(text)) process.exit(2);
} catch (e) {
  console.error(`trylode: ${e.message}`);
  process.exit(1);
}
