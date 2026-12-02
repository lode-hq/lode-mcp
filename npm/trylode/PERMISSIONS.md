# trylode: what it reads, writes and sends

`npx trylode setup` and `npx trylode remove` run the Lode Integration Check skill's `init` command. They run only inside a project folder (one with `.git`, `package.json` or a similar marker), never in your home folder or the root.

## Writes (only with `--yes`; without it, nothing is written)

- `.mcp.json`: one `"lode"` server entry, `https://trylode.io/mcp?src=setup`. Other entries are unchanged.
- `.cursor/mcp.json`: the same entry for Cursor.
- `CLAUDE.md` (created if missing) and `AGENTS.md` (only if it already exists): one marked block with the Lode rules line, added at the end. Nothing else in the file changes.
- `.cursor/rules/lode.mdc`: the rules line as a Cursor rule.
- `.claude/skills/lode-integration-check/`: a copy of the Lode Integration Check skill.
- `.claude/lode-init.json`: a note of what was added, so `remove` can undo exactly that.

`--no-rules` leaves the rules line out. `--client claude` or `--client cursor` writes for one client only.

### Only with `--gate` (Lode Gate, Claude Code only, off unless you add it)

- `.claude/settings.local.json`: one `PreToolUse` hook entry that runs `.claude/skills/lode-integration-check/scripts/gate.mjs` before shell commands. This file is yours only, so nobody who clones the project gets Gate without choosing it. Setup never writes the shared `.claude/settings.json`.
- `.claude/.gitignore` (only inside a git repository): two lines at the end, a comment and `settings.local.json`, so git never picks up the hook. `remove` takes out exactly those two lines, never a line you wrote.
- `.claude/skills/lode-integration-check/scripts/gate.mjs` and `gate-packages.json`: the hook and Lode's list of package names it looks for.

If a `gate.mjs` or `gate-packages.json` that differs from this package's copy is already in the project, setup refuses (exit 2) rather than point the hook at it.

### Only with `--triage` (the failure hook, Claude Code only, off unless you add it)

The same as `--gate`, for a second hook: one `PostToolUseFailure` entry in `.claude/settings.local.json` that runs `.claude/skills/lode-integration-check/scripts/failure-hook.mjs` after a shell command fails, plus that script and `failure-signals.json`. When a command fails with an integration error it recognises, it sends Lode (`POST https://trylode.io/v1/triage`) only the one app and platform named and a failure code, worked out on your machine; never the error text, the command, paths, versions or file contents. `npx trylode remove --triage --yes` takes out only the failure hook.

## Reads

Only the files above, to see what is already there. It never follows links, never edits a file it can't parse or couldn't write back exactly (a repeated key, or a number JSON can't keep exactly), and refuses files that are links, hard links, larger than 1 MB or not plain UTF-8.

## Sends

Setup and remove make no network requests. The `?src=setup` code in the server address only tells Lode, when your agent later connects, that the connection came from this command. The skill it copies sends requests to Lode only when your agent uses it; what it sends is in `skill/PERMISSIONS.md`.

**Lode Gate, if you add it,** runs on your machine before each shell command the agent runs in Claude Code. It sends a request to Lode (`POST https://trylode.io/v1/gate`, 1.5 second limit) only when the command installs a package on Lode's list: those package names, the package manager, Lode platform codes worked out from config file names (never their contents), the mode and a random code for the Claude Code session. Never the command, versions, paths, file contents or the session id. Lode's answer is added to the agent's context as facts; Gate never blocks an install, and if Lode is slow or offline nothing changes. Set `LODE_GATE_LOG=0` to get the facts with nothing kept by Lode. Full detail: `skill/PERMISSIONS.md`.

## Removes

`npx trylode remove --yes` takes out only the entries, blocks, rule file, skill copy and Gate hook that setup added, and deletes a file only when nothing else is left in it. `npx trylode remove --gate --yes` takes out only Lode Gate.
