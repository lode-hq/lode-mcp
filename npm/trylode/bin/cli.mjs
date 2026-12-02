#!/usr/bin/env node
// npx trylode setup (LOD-248, Paul approved 01-12-2026): puts Lode into this project for the coding agents that read it.
// It is the Lode Integration Check skill's reviewed `init`, packaged: it writes Lode's MCP server (address tagged
// ?src=setup), the rules line (CLAUDE.md, AGENTS.md if present, .cursor/rules/lode.mdc) and the skill, shows the plan
// first and writes only with --yes. It sends nothing to Lode. `npx trylode remove --yes` undoes only what it added.
// With --gate (LOD-262) it also runs the skill's reviewed `init --gate` (warn mode, .claude/settings.local.json only).
// No dependencies, no install scripts. See PERMISSIONS.md.

const USAGE = `Usage:
  npx trylode setup [--yes] [--client claude|cursor|all] [--no-rules] [--gate] [--triage]
      Shows what it would add to this project, and adds it with --yes:
        .mcp.json and .cursor/mcp.json: one "lode" server entry (other entries unchanged)
        CLAUDE.md, AGENTS.md (only if present), .cursor/rules/lode.mdc: the Lode rules line
        .claude/skills/lode-integration-check/: the Lode Integration Check skill
      --gate  Also enables Lode Gate for Claude Code in .claude/settings.local.json (user-local, not shared).
              Injects Lode's facts into the agent's context before installing a known package; never blocks.
      --triage  Also enables the Lode failure hook for Claude Code in .claude/settings.local.json (user-local, not shared).
              When a command fails with an integration error it recognises, adds Lode's facts to the agent's context; never blocks.
  npx trylode remove [--yes] [--gate] [--triage]
      Takes out only what setup (or the skill's init) added.
      --gate  Removes only Lode Gate (leaves the rest of your Lode setup intact).
      --triage  Removes only the Lode failure hook.

Setup and remove send nothing to Lode. What Lode Gate sends when it runs: PERMISSIONS.md. More: https://trylode.io/agents/`;

// LOD-262 (Paul's wording, 02-12-2026): the one line setup adds when Gate is not on.
const GATE_OFFER = 'Optional for Claude Code: Lode Gate adds Lode\'s facts to your agent\'s context before installing a known package (never blocks). Enable with: npx trylode setup --gate --yes';

const argv = process.argv.slice(2);
const cmd = argv[0];
// Only these flags are passed on; anything else is ignored. --gate is handled here (warn mode, this person only):
// --shared and --mode are never passed through, so setup can't put the hook in a committed file (LOD-262).
const flags = [];
let gate = false, triage = false, client = 'all';
for (let i = 1; i < argv.length; i++) {
  const a = argv[i];
  if (a === '--yes' || a === '--no-rules') flags.push(a);
  else if (a === '--gate') gate = true;
  else if (a === '--triage') triage = true;
  else if (a === '--client' && ['claude', 'cursor', 'all'].includes(argv[i + 1])) { client = argv[i + 1]; flags.push(a, argv[i + 1]); i++; }
}
const yes = flags.includes('--yes') ? ['--yes'] : [];
// A refusal (nothing changed because a file looked wrong) exits 2, so a script calling setup notices.
const OK = /^(Done|Removed):|would (change|write) these files|already set up|already on in this project|Nothing to remove/;

async function steps() {
  const { main } = await import('../skill/scripts/lode.mjs');
  const run = async (args) => String(await main(args));
  if (cmd === 'setup') {
    const first = await run(['init', '--src', 'setup', ...flags]);
    if (!OK.test(first)) return { out: [first], ok: false };
    if (client === 'cursor') return { out: [first, ...(gate || triage ? ['Lode Gate and the failure hook are for Claude Code only, so they were ignored with --client cursor.'] : [])], ok: true };
    if (gate || triage) {
      const out = [first]; let ok = true;
      for (const [on, f] of [[gate, '--gate'], [triage, '--triage']]) if (on) { const g = await run(['init', f, '--src', 'setup', ...yes]); out.push(g); ok = ok && OK.test(g); }
      return { out, ok };
    }
    // Offer Gate only when it isn't on yet (a dry run of the reviewed check; it writes nothing)
    const dry = await run(['init', '--gate', '--src', 'setup']);
    return { out: [first, ...(/already on in this project/.test(dry) ? [] : [GATE_OFFER])], ok: true };
  }
  if (cmd === 'remove') {
    // Each hook first (only the ones that are on are reported), then the rest unless only hooks were named
    const hooks = gate || triage ? [gate && '--gate', triage && '--triage'].filter(Boolean) : ['--gate', '--triage'];
    const outs = [];
    for (const f of hooks) { const g = await run(['init', f, '--remove', '--src', 'setup', ...yes]); if (!/Nothing to remove/.test(g) || gate || triage) outs.push(g); }
    if (gate || triage) return { out: outs, ok: outs.every((o) => OK.test(o)) };
    const rest = await run(['init', '--remove', '--src', 'setup', ...yes]);
    return { out: [...outs, rest], ok: OK.test(rest) && outs.every((o) => OK.test(o)) };
  }
  return null;
}

try {
  const r = await steps();
  if (!r) { console.log(USAGE); process.exit(cmd && !['help', '--help', '-h'].includes(cmd) ? 1 : 0); }
  console.log(r.out.join('\n\n'));
  if (!r.ok) process.exit(2);
} catch (e) {
  console.error(`trylode: ${e.message}`);
  process.exit(1);
}
