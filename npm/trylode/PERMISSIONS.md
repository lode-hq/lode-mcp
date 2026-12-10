# trylode: what it reads, writes and sends

`npx trylode setup` and `npx trylode remove` run the Lode Integration Check skill's `init` command. They run only inside a project folder (one with `.git`, `package.json` or a similar marker), never in your home folder or the root.

## Writes (only with `--yes`; without it, nothing is written)

- `.mcp.json`: one `"lode"` server entry, `https://trylode.io/mcp?src=setup`. Other entries are unchanged.
- `.cursor/mcp.json`: the same entry for Grok Build.
- `.vscode/mcp.json`: the same entry for VS Code (under `"servers"`). VS Code's Copilot reads the `.mcp.json` entry above.
- `.gemini/settings.json`: the same entry for Gemini CLI (as `"httpUrl"`). Other settings are unchanged.
- `.codex/config.toml`: one marked `[mcp_servers.lode]` block with the same address, added at the end, for Codex. Codex reads this file only in a project you have marked trusted. Setup doesn't parse TOML, so it adds the block only when every other mention of `mcp_servers` is a plain `[mcp_servers.<name>]` header for another server and the file has no arrays of tables, `\u` escapes, unclosed multi-line strings or `lode` key; otherwise the file is left alone and setup prints the lines to add by hand. `remove` takes the block out only if setup recorded adding it and nothing was added under it. It deletes the file only if setup created it and nothing else is left.
- `opencode.json` (at the project root): one `"lode"` server entry under `"mcp"` > `"servers"`, `{"type": "remote", "url": "https://trylode.io/mcp?src=opencode"}`, for OpenCode. Other entries are unchanged. Setup leaves the file alone and prints the entry to add by hand when an `opencode.json` is not plain JSON, when an `opencode.jsonc` is there (its comments are never rewritten), when `"mcp"` holds servers in the older form (directly under `"mcp"`), or when `"mcp"` or `"servers"` is null, or its `"lode"` entry isn't at one of Lode's own addresses. `remove` takes out only that entry (a note in `.claude/lode-init.json` cannot name another), and `"servers"`, `"mcp"` or the file only if the note says setup created them and nothing else is left in them.
- `.agents/mcp_config.json`: one `"lode"` server entry under `"mcpServers"`, `{"serverUrl": "https://trylode.io/mcp?src=setup"}`, for Antigravity. Other entries are unchanged. Setup leaves the file alone and prints the entry to add by hand when it is not plain JSON or `"mcpServers"` is null or not an object. `remove` takes out only a `"lode"` entry at one of Lode's own addresses, and deletes the file only if setup created it and nothing else is left, and the `.agents` folder only if setup created it too and it is then empty.
- `CLAUDE.md`, `AGENTS.md` and `GEMINI.md` (each created if missing; `AGENTS.md` left out with `--no-agents-md`): one marked block with the Lode rules line, added at the end. Nothing else in the file changes. Codex, Copilot, OpenCode and Antigravity read `AGENTS.md`; Gemini CLI reads `GEMINI.md`. `remove` takes out only that block, and deletes the file if nothing but blank lines is left.
- `.cursor/rules/lode.mdc`: the rules line as a Grok Build rule.
- Only with `--no-agents-md`: the rules line in `.github/copilot-instructions.md` (for Copilot), since Copilot would otherwise not get it.
- `.grok/rules/lode.md`: the same rules line for Grok Build's terminal app, only when it won't be in `AGENTS.md` (with `--client cursor`, or `--no-agents-md` and no `AGENTS.md`).
- `.claude/skills/lode-integration-check/`: a copy of the Lode Integration Check skill.
- `.agents/skills/lode-integration-check/` (for Codex, Gemini CLI, OpenCode and Antigravity) and `.github/skills/lode-integration-check/` (for VS Code's Copilot): the same copy of the skill. Remove deletes only the files setup copied that are unchanged, and any folder left empty.
- `.claude/lode-init.json`: a note of what was added, so `remove` can undo exactly that. `remove` also deletes the `.claude` folder (and `.claude/skills`) only when setup created it and it is empty.

`--no-rules` leaves the rules line out (the server entries are still written). `--client` writes for one client only: `claude` writes `.mcp.json`, `CLAUDE.md` and `AGENTS.md`; `cursor` writes `.cursor/mcp.json`, `.cursor/rules/lode.mdc` and `.grok/rules/lode.md`; `--client vscode` writes `.mcp.json`, `.vscode/mcp.json` and `AGENTS.md` (`.github/copilot-instructions.md` instead with `--no-agents-md`); `--client gemini` writes `.gemini/settings.json` and `GEMINI.md`; `--client codex` writes `.codex/config.toml` and `AGENTS.md`; `--client opencode` writes `opencode.json` and `AGENTS.md` (OpenCode reads `AGENTS.md`); `--client antigravity` writes `.agents/mcp_config.json` and `AGENTS.md`. Each also copies the skill to `.claude/skills/` and writes the note; `vscode` also copies it to `.github/skills/`, and `gemini`, `codex`, `opencode` and `antigravity` to `.agents/skills/`. Lode Gate and the other hooks are added only with `--client claude` or no `--client`.

### Only with `--gate` (Lode Gate, Claude Code only, off unless you add it)

- `.claude/settings.local.json`: one `PreToolUse` hook entry that runs `.claude/skills/lode-integration-check/scripts/gate.mjs` before shell commands. This file is yours only, so nobody who clones the project gets Gate without choosing it. Setup never writes the shared `.claude/settings.json`.
- `.claude/.gitignore` (only inside a git repository): two lines at the end, a comment and `settings.local.json`, so git never picks up the hook. `remove` takes out exactly those two lines, never a line you wrote.
- `.claude/skills/lode-integration-check/scripts/gate.mjs` and `gate-packages.json`: the hook and Lode's list of package names it looks for.

If a `gate.mjs` or `gate-packages.json` that differs from this package's copy is already in the project, setup refuses (exit 2) rather than point the hook at it.

### Only with `--triage` (the failure hook, Claude Code only, off unless you add it)

The same as `--gate`, for a second hook: one `PostToolUseFailure` entry in `.claude/settings.local.json` that runs `.claude/skills/lode-integration-check/scripts/failure-hook.mjs` after a shell command fails, plus that script and `failure-signals.json`. When a command fails with an integration error it recognises, it sends Lode (`POST https://trylode.io/v1/triage`) only the one app and platform named and a failure code, worked out on your machine; never the error text, the command, paths, versions or file contents. `npx trylode remove --triage --yes` takes out only the failure hook.

### Only with `--verify` (the verify hook, Claude Code only, off unless you add it)

The same as `--gate`, for a third hook: one `Stop` entry in `.claude/settings.local.json` that runs `.claude/skills/lode-integration-check/scripts/verify.mjs --hook` when the agent is about to finish, plus that script and `gate-packages.json`. It does what `npx trylode verify` does (below), only when the project's packages on Lode's list, their versions or its platform files changed since its last run in that session, and stops the agent once for each new finding of `sdk-deprecated`, `installed-affected` or `plan-needed`, never twice for the same one. `npx trylode remove --verify --yes` takes out only the verify hook.

### `npx trylode verify` (writes nothing)

Reads `package.json`, `package-lock.json` (installed versions only), `requirements.txt` and `pyproject.toml`, never through links, and whether platform config files exist (names only). Only when the project uses a package on Lode's list, it sends `POST https://trylode.io/v1/gate?log=0` with those package names and Lode platform codes, with logging off, plus one run code with the first request (`hook`, `cli` or `ci`: the verify hook, the command, or the command in CI), of which Lode keeps only that code and the date, to count runs; and, when a platform config file was found, it reads the public change feed `https://trylode.io/api/changes.json`; never versions, paths, file contents or anything else. Installed versions are compared with the advisory ranges in Lode's answer on your machine. Exit code 1 only when a finding has a code you list with `--fail-on`; if Lode can't be reached it says so and exits 0. Environment variables it reads: `CI` (to choose the run code `ci`) and, for the hook, `CLAUDE_PROJECT_DIR` (the project folder).

### Lookups: `find`, `check`, `list`, `platforms`, `stack`, `overlap`, `triage` (write nothing)

Each runs the skill's command of the same name and sends only what you look up. `find` sends `GET https://trylode.io/v1/integrations` with the platform and any category, needs, region, stack app names and framework you give. `triage` sends `GET https://trylode.io/v1/triage` with the app, the platform, the symptom code and, if given, the HTTP status class and object code; never error text or logs. `find` and `triage` also read, and `check`, `list`, `stack` and `overlap` only read, Lode's public JSON files under `https://trylode.io/api/`. `stack` also reads, in the current folder only (plain files of at most 1 MB, never through a link), the manifest file names the skill lists (`package.json`, `requirements.txt`, `pyproject.toml`, `Gemfile`, `go.mod`, variable names from `.env.example`, `vercel.json`, `netlify.toml`, `supabase/config.toml`) and sends none of them. `--share` and `--project-code` are dropped, so a lookup never sends a choice, an outcome or a manifest, and never writes a file. Choices and decision records need the skill (`npx trylode setup`), which asks first. Each lookup's user agent is `lode-skill/<version> (trylode; +https://trylode.io/agents/)`, so Lode can count lookups apart from the installed skill. Environment variables a lookup reads: `LODE_BASE` (another Lode address, for testing) and `LODE_UA` (replaces that user agent).

## Reads

Only the files above, to see what is already there. It never follows links, never edits a file it can't parse or couldn't write back exactly (a repeated key, or a number JSON can't keep exactly), and refuses files that are links, hard links, larger than 1 MB or not plain UTF-8.

## Sends

Setup and remove make no network requests. The `?src=setup` code in the server address only tells Lode, when your agent later connects, that the connection came from this command. The skill it copies sends requests to Lode only when your agent uses it; what it sends is in `skill/PERMISSIONS.md`.

**Lode Gate, if you add it,** runs on your machine before each shell command the agent runs in Claude Code. It sends a request to Lode (`POST https://trylode.io/v1/gate`, 1.5 second limit) only when the command installs a package on Lode's list: those package names, the package manager, Lode platform codes worked out from config file names (never their contents), the mode, which agent (`claude-code`) and a random code for the Claude Code session. Never the command, versions, paths, file contents or the session id. Lode's answer is added to the agent's context as facts; Gate never blocks an install, and if Lode is slow or offline nothing changes. Set `LODE_GATE_LOG=0` to get the facts with nothing kept by Lode. Full detail: `skill/PERMISSIONS.md`.

## Removes

`npx trylode remove --yes` takes out only the entries, blocks, rule files, skill copy and Gate hook that setup added, and deletes a file only when nothing else is left in it. `npx trylode remove --gate --yes` takes out only Lode Gate.
