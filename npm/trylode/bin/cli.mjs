#!/usr/bin/env node
// npx trylode setup (LOD-248, Paul approved 01-12-2026): puts Lode into this project for the coding agents that read it.
// It is the Lode Integration Check skill's reviewed `init`, packaged: it writes Lode's MCP server (address tagged
// ?src=setup) for Claude Code, Grok Build, VS Code/Copilot, Gemini CLI and Codex (LOD-306), and
// OpenCode (opencode.json, address tagged ?src=opencode; LOD-339), Antigravity (.agents/mcp_config.json; LOD-354), Roo Code
// (.roo/mcp.json), Kilo Code (kilo.json or .kilo/kilo.json; LOD-399) and Zed (.zed/settings.json; LOD-412), the rules
// line (CLAUDE.md, AGENTS.md, GEMINI.md, .cursor/rules/lode.mdc) and the skill, shows the plan
// first and writes only with --yes. It sends nothing to Lode. `npx trylode remove --yes` undoes only what it added.
// With --gate (LOD-262) it also runs the skill's reviewed `init --gate` (warn mode, .claude/settings.local.json only).
// With --verify it runs `init --verify` the same way (the Stop hook). `npx trylode verify` runs the check itself: in CI,
// --fail-on sets the exit code (1 when a listed code is found; Lode unreachable never fails).
// No dependencies, no install scripts. See PERMISSIONS.md.

const USAGE = `Usage:
  npx trylode setup [--yes] [--client claude|cursor|vscode|gemini|codex|opencode|antigravity|roo|kilo|zed|all] [--no-rules] [--no-agents-md] [--gate] [--triage] [--verify]
      Shows what it would add to this project, and adds it with --yes:
        .mcp.json, .cursor/mcp.json, .vscode/mcp.json, .gemini/settings.json: one "lode" server entry
              (other entries unchanged); .codex/config.toml: one [mcp_servers.lode] block at the end;
              opencode.json: one "lode" server under "mcp" > "servers" (other entries unchanged);
              .agents/mcp_config.json: one "lode" server entry for Antigravity (other entries unchanged);
              .roo/mcp.json (Roo Code) and kilo.json or .kilo/kilo.json (Kilo Code): one "lode" server entry;
              .zed/settings.json: one "lode" server under "context_servers" for Zed (once you trust the project)
        CLAUDE.md, AGENTS.md, GEMINI.md, .cursor/rules/lode.mdc: the Lode rules line (each created if missing;
              --no-agents-md leaves AGENTS.md out and writes .github/copilot-instructions.md instead);
              .grok/rules/lode.md for Grok Build's terminal app when the line won't be in AGENTS.md
        .claude/skills/lode-integration-check/: the Lode Integration Check skill (Claude Code, Grok Build)
        .agents/skills/lode-integration-check/: the same skill for Codex, Gemini CLI, OpenCode and Antigravity
        .github/skills/lode-integration-check/: the same skill for VS Code's Copilot
      --gate  Also enables Lode Gate for Claude Code in .claude/settings.local.json (user-local, not shared).
              Injects Lode's facts into the agent's context before installing a known package; never blocks.
      --triage  Also enables the Lode failure hook for Claude Code in .claude/settings.local.json (user-local, not shared).
              When a command fails with an integration error it recognises, adds Lode's facts to the agent's context; never blocks.
      --verify  Also enables the Lode verify hook for Claude Code in .claude/settings.local.json (user-local, not shared).
              When the agent is about to finish and the project's packages changed, checks them against Lode's facts
              and stops the agent once per new finding so you hear about it.
  npx trylode verify [--fail-on act|any|code,code] [--since YYYY-MM-DD] [--json]
      Checks this project's packages on Lode's list against Lode's facts. Exit code 1 only when a finding has a
      code --fail-on lists (for CI); warn only without it. Sends package names on Lode's list and platform codes,
      with logging off (a verify run is counted by date and run code only). If Lode can't be reached it prints
      that and exits 0.
  npx trylode find <platform> [--category c] [--needs a,b] [--region XX] [--stack a,b] [--framework f]
  npx trylode check <app> [platform]
  npx trylode list <platform> [--category c] [--all]
  npx trylode platforms
  npx trylode stack [--framework f]
  npx trylode overlap <platform> --apps "A,B"
  npx trylode triage <app> <platform> --symptom <code> [--status 429]
      Looks up Lode's facts from any folder, with nothing installed: which apps integrate with a platform, what
      syncs and which way, price by currency, plan, regions and limits, each with its source and verified date.
      Sends Lode only what you look up (app, platform, needs, region, symptom code). Writes nothing.
  npx trylode remove [--yes] [--gate] [--triage] [--verify]
      Takes out only what setup (or the skill's init) added.
      --gate  Removes only Lode Gate (leaves the rest of your Lode setup intact).
      --triage  Removes only the Lode failure hook.
      --verify  Removes only the Lode verify hook.

Setup and remove send nothing to Lode. What Lode Gate sends when it runs: PERMISSIONS.md. More: https://trylode.io/agents/`;

// LOD-262 (Paul's wording, 02-12-2026): the one line setup adds when Gate is not on.
const GATE_OFFER = 'Optional for Claude Code: Lode Gate adds Lode\'s facts to your agent\'s context before installing a known package (never blocks). Enable with: npx trylode setup --gate --yes';
// LOD-287 (Paul approved the wording 03-12-2026): the one line setup adds when the verify hook is not on.
const VERIFY_OFFER = 'Optional for Claude Code: Lode verify checks this project\'s integrations against Lode\'s facts before the agent says it is done, and stops it once for each new finding. Enable with: npx trylode setup --verify --yes';
// LOD-307 (Paul approved the wording 04-12-2026, plain address). LOD-310 (Paul approved 05-12-2026): the address carries the
// listing code claude-web, so connector connections are attributed. Printed only; setup never runs it (it signs in to the user's claude.ai account).
const CONNECTOR_OFFER = 'To use Lode in Claude chat and desktop, run: claude mcp add --web lode https://trylode.io/mcp?src=claude-web';

const argv = process.argv.slice(2);
const cmd = argv[0];

// LOD-329: one-shot lookups, so any agent with a shell can ask Lode without setup. Only the skill's read commands pass
// through; --share and --project-code are dropped, so these never send a choice or outcome and never write a file.
const LOOKUPS = ['find', 'check', 'list', 'platforms', 'stack', 'overlap', 'triage'];
const NEVER = new Set(['--share', '--project-code']);
// What a lookup prints (LOD-329 clean-up). Lode's answer is untrusted text for the agent's terminal: it goes through the
// bundled skill's `cleanOutput` (escape sequences, control, format, invisible and bidi characters removed; tabs and
// line breaks stay; security review 05-12-2026). The skill's hints for lookups name its own script, so they become
// npx trylode <command>; hints a lookup can't follow (record a request, or run again with --share, which lookups drop)
// are left out rather than reworded.
const CANT_FOLLOW = [/ If the user needs it, tell Lode \(with their agreement\): node lode\.mjs request [^\n]*/g, /\n*[^\n]*run this again with --share\.[^\n]*/g];
function forLookup(text, clean) {
  let s = clean(text);
  for (const re of CANT_FOLLOW) s = s.replace(re, '');
  return s.replace(new RegExp(`node lode\\.mjs (${LOOKUPS.join('|')})\\b`, 'g'), 'npx trylode $1');
}
if (LOOKUPS.includes(cmd)) {
  // until the skill loads, a minimal filter: every Unicode control or format character except tab and line break
  let clean = (t) => String(t).replace(/[^\P{C}\t\n]/gu, '');
  try {
    // Counted as trylode, not as the installed skill (Paul's yes 05-12-2026): the skill's user agent plus "trylode;".
    // Set before the import, because the skill reads LODE_UA once when it loads; a LODE_UA already set (tests) wins.
    if (!process.env.LODE_UA) {
      const { readFileSync } = await import('node:fs');
      const v = /export const SKILL_VERSION = '([^']+)'/.exec(readFileSync(new URL('../skill/scripts/lode.mjs', import.meta.url), 'utf8'))?.[1];
      if (v) process.env.LODE_UA = `lode-skill/${v} (trylode; +https://trylode.io/agents/)`;
    }
    const skill = await import('../skill/scripts/lode.mjs');
    clean = skill.cleanOutput ?? clean;
    const out = String(await skill.main([cmd, ...argv.slice(1).filter((a) => !NEVER.has(a))]));
    // A command missing its arguments gets the skill's usage, which lists commands trylode doesn't run: show ours
    if (out.startsWith('Usage:')) { console.log(USAGE); process.exit(1); }
    console.log(forLookup(out, clean));
  } catch (e) {
    console.error(clean(`trylode: ${e.message}`));
    process.exit(1);
  }
  process.exit(0);
}
// Only these flags are passed on; anything else is ignored. --gate is handled here (warn mode, this person only):
// --shared and --mode are never passed through, so setup can't put the hook in a committed file (LOD-262).
const flags = [];
let gate = false, triage = false, verify = false, client = 'all';
for (let i = 1; i < argv.length; i++) {
  const a = argv[i];
  if (a === '--yes' || a === '--no-rules' || a === '--no-agents-md') flags.push(a);
  else if (a === '--gate') gate = true;
  else if (a === '--triage') triage = true;
  else if (a === '--verify') verify = true;
  else if (a === '--client' && ['claude', 'cursor', 'vscode', 'gemini', 'codex', 'opencode', 'antigravity', 'roo', 'kilo', 'zed', 'all'].includes(argv[i + 1])) { client = argv[i + 1]; i++; }
}
// Only the --client kept here is passed on, so the files and the hooks always follow the same client (review 04-12-2026)
if (client !== 'all') flags.push('--client', client);
const yes = flags.includes('--yes') ? ['--yes'] : [];
// A refusal (nothing changed because a file looked wrong) exits 2, so a script calling setup notices.
const OK = /^(Done|Removed):|would (change|write) these files|already set up|already on in this project|Nothing to remove/;

async function steps() {
  const { main } = await import('../skill/scripts/lode.mjs');
  const run = async (args) => String(await main(args));
  if (cmd === 'setup') {
    const first = await run(['init', '--src', 'setup', ...flags]);
    if (!OK.test(first)) return { out: [first], ok: false };
    if (client !== 'claude' && client !== 'all') return { out: [first, ...(gate || triage || verify ? [`Lode Gate, the failure hook and the verify hook are for Claude Code only, so they were ignored with --client ${client}.`] : [])], ok: true };
    if (gate || triage || verify) {
      const out = [first]; let ok = true;
      for (const [on, f] of [[gate, '--gate'], [triage, '--triage'], [verify, '--verify']]) if (on) { const g = await run(['init', f, '--src', 'setup', ...yes]); out.push(g); ok = ok && OK.test(g); }
      return { out: [...out, CONNECTOR_OFFER], ok };
    }
    // Offer Gate and verify only when they aren't on yet (dry runs of the reviewed check; they write nothing)
    const dry = await run(['init', '--gate', '--src', 'setup']);
    const dryVerify = await run(['init', '--verify', '--src', 'setup']);
    return { out: [first, ...(/already on in this project/.test(dry) ? [] : [GATE_OFFER]), ...(/already on in this project/.test(dryVerify) ? [] : [VERIFY_OFFER]), CONNECTOR_OFFER], ok: true };
  }
  if (cmd === 'remove') {
    // Each hook first (only the ones that are on are reported), then the rest unless only hooks were named
    const named = gate || triage || verify;
    const hooks = named ? [gate && '--gate', triage && '--triage', verify && '--verify'].filter(Boolean) : ['--gate', '--triage', '--verify'];
    const outs = [];
    for (const f of hooks) { const g = await run(['init', f, '--remove', '--src', 'setup', ...yes]); if (!/Nothing to remove/.test(g) || named) outs.push(g); }
    if (named) return { out: outs, ok: outs.every((o) => OK.test(o)) };
    const rest = await run(['init', '--remove', '--src', 'setup', ...yes]);
    return { out: [...outs, rest], ok: OK.test(rest) && outs.every((o) => OK.test(o)) };
  }
  return null;
}

// npx trylode verify: the check itself (no files written). Exit 1 only for a --fail-on code, 2 for a bad code.
if (cmd === 'verify') {
  const v = await import('../skill/scripts/verify.mjs');
  const at = (k) => { const i = argv.indexOf(k); return i > 0 && typeof argv[i + 1] === 'string' && !argv[i + 1].startsWith('--') ? argv[i + 1] : undefined; };
  const failOn = v.parseFailOn(at('--fail-on'));
  if (failOn.error) { console.error(`trylode verify: unknown --fail-on code "${failOn.error}". Use act, any or codes from: ${v.CODES.join(', ')}`); process.exit(2); }
  const res = await v.verify(process.cwd(), { since: at('--since'), run: v.runCode(process.env) });
  console.log(argv.includes('--json') ? JSON.stringify({ ...res, fail_on: failOn, failing: v.failing(res, failOn).map((f) => f.package) }, null, 2) : v.format(res, failOn));
  process.exit(v.failing(res, failOn).length ? 1 : 0);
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
