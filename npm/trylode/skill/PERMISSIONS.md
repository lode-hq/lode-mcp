# What the Lode Integration Check skill reads, sends and keeps

The skill is one script (`scripts/lode.mjs`) with no dependencies and no install scripts. It talks only to
`https://trylode.io`. Nothing is sent without a command you run, and the optional sharing flag `--share` is
added only after the user agrees. Lode never receives error messages, logs, code, prompts, file contents or
secrets. Privacy policy: https://trylode.io/privacy/

| Command | Reads on your machine | Sends to Lode | Writes on your machine |
|---|---|---|---|
| `check`, `list`, `platforms`, `find` | nothing | the app, platform and the options you pass (needs, region, stack names, framework) | nothing |
| `request` | nothing | the app, platform, needs and region | nothing |
| `chose`, `outcome` | nothing | only with `--share`: the chosen and considered apps, fixed codes, needs and region | `chose`: `lode-integrations.json` |
| `overlap` | nothing | the apps' record ids it reads; with `--share`: platform, app list, region | nothing |
| `recheck`, `drop` | `lode-integrations.json` | with `--share`: random project code, Lode ids, states, reason codes, days since chosen | `lode-integrations.json`, a matching ADR |
| `adr` | `lode-integrations.json`, the ADR it updates | with `--share`: project code, platform, Lode ids, fixed codes, days | `docs/adr/NNN-<platform>-<app>.md` |
| `stack` | `package.json`, `requirements.txt`, `pyproject.toml`, `Gemfile`, `go.mod`, variable NAMES in `.env.example`, `vercel.json`, `netlify.toml`, `supabase/config.toml` | with `--share`: the app and platform codes found, the framework | nothing |
| `triage` | nothing | the app, platform, one fixed symptom code, the HTTP status if given (only its class is kept) and the `--object` code if given (sent only when it is one of the platform's object codes, otherwise not sent); with `--share`: the outcome code and the `--switched-to` app | nothing |
| `init` | `.mcp.json`, `.cursor/mcp.json`, `.claude/lode-init.json`, `CLAUDE.md`, `AGENTS.md`, `.cursor/rules/lode.mdc` | nothing | only with `--yes`, only inside a project folder and never through links: one `lode` entry in those MCP files, a copy of this skill in `.claude/skills/`, the Lode rules line as one marked block at the end of `CLAUDE.md` (created if missing) and `AGENTS.md` (only if it exists) and as `.cursor/rules/lode.mdc` (left out with `--no-rules`), and a note of what was added in `.claude/lode-init.json`; a file it can't parse is left alone; `init --remove --yes` undoes only what init added (the rules block only when unchanged); with `--src setup` (used by `npx trylode setup`) the entry's address is `https://trylode.io/mcp?src=setup`, and `--remove` recognises either address |
| `init --gate` (Lode Gate, opt-in) | `.claude/settings.local.json` (or `.claude/settings.json` with `--shared`), `.claude/lode-init.json`, the Gate files already in `.claude/skills/lode-integration-check/` | nothing | only with `--yes`, only inside a project folder and never through links: one PreToolUse hook entry in that settings file (by default only for you: Claude Code keeps `settings.local.json` out of git; `--shared` gives it to everyone who opens the project), a copy of this skill with `gate.mjs` and `gate-packages.json` in `.claude/skills/` (it never overwrites a file, and refuses if Gate files already there differ from its own), and a note in `.claude/lode-init.json`; `init --gate --remove --yes` deletes only the files it copied, unchanged, from its fixed list |
| Gate hook (`scripts/gate.mjs`, runs before each shell command once switched on) | the shell command Claude is about to run and the session id (on your machine only; the id is used only to name the temp file below), the project folder (`CLAUDE_PROJECT_DIR`, else the working folder), whether `vercel.json`, `.vercel/project.json`, `netlify.toml`, `supabase/config.toml`, `wrangler.toml`, `wrangler.json` or `wrangler.jsonc` exist there (names only, never contents), `gate-packages.json`, and `LODE_GATE_LOG` | only when the command installs a package on Lode's list: those package names, the package manager, the platform codes found, the mode and a random code for the Claude Code session; never the command, versions, paths, file contents or the session id; with `LODE_GATE_LOG=0` Lode keeps nothing except the daily rate-limit count | a random session code in your temp folder (tidied after a day) |

Connect the MCP server at `https://trylode.io/mcp?log=0` to keep Lode from logging your requests (only the daily
rate-limit count and anything you choose to send are kept).
