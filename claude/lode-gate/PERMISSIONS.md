# Lode Gate plugin: what it reads, writes and sends

Lode Gate is a Claude Code hook. Installing this plugin is how you switch it on; uninstalling or disabling it switches it off. It never blocks a command, and if Lode is slow, offline or returns something unexpected, nothing changes.

| What | Reads | Sends to Lode | Writes |
|---|---|---|---|
| The hook (`scripts/gate.mjs`, runs before each shell command Claude runs) | the shell command Claude is about to run and the session id (on your machine only; the id is used only to name the temp file below), the project folder (`CLAUDE_PROJECT_DIR`, else the working folder), whether `vercel.json`, `.vercel/project.json`, `netlify.toml`, `supabase/config.toml`, `wrangler.toml`, `wrangler.json` or `wrangler.jsonc` exist there (names only, never contents), `gate-packages.json`, and `LODE_GATE_LOG` | only when the command installs a package on Lode's list (`npm`, `pnpm`, `yarn`, `bun`, `pip`, `uv` or `poetry`): one `POST https://trylode.io/v1/gate` with a 1.5 second limit, holding those package names, the package manager, the platform codes found, the mode and a random code for the Claude Code session; never the command, versions, paths, file contents or the session id; with `LODE_GATE_LOG=0` Lode keeps nothing except the daily rate-limit count | a random session code in your temp folder (tidied after a day) |

**What comes back.** Lode's facts for those packages: the platform plan each needs, the regions Lode records, whether Lode's record is verified, and whether the package's latest version is deprecated or has a published security advisory (OSV.dev). They are added to Claude's context as facts, not instructions: control characters are removed, any line that looks like a command or links anywhere but trylode.io, npmjs.com, pypi.org or osv.dev is dropped, and the text is cut at 1,200 characters. A version pinned in the command is checked against advisory ranges on your machine; the version is never sent.

**What Lode keeps.** The fields above, with the date, the client (`lode-gate`) and an anonymous daily caller code; no IP address. See https://trylode.io/privacy/.

**The code** is the same `gate.mjs` and `gate-packages.json` as in the Lode Integration Check skill (`skills/lode-integration-check/scripts/`), copied in unchanged. No dependencies, nothing runs on install.
