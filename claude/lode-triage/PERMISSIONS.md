# Lode failure hook plugin: what it reads, writes and sends

Installing this plugin is how you switch the failure hook on; uninstalling or disabling it switches it off. It never blocks a command, and if Lode is slow, offline or returns something unexpected, nothing changes.

| What | Reads | Sends to Lode | Writes |
|---|---|---|---|
| Failure hook (`scripts/failure-hook.mjs`, runs after a shell command fails, once switched on) | the failed command and its output (on your machine only; never sent or stored), the session id (only to name the temp file below), whether `vercel.json`, `.vercel/project.json`, `netlify.toml`, `supabase/config.toml`, `wrangler.toml`, `wrangler.json` or `wrangler.jsonc` exist (names only), `failure-signals.json`, and `LODE_GATE_LOG` | only when the output shows an integration failure it recognises and names exactly one app and one platform from Lode's list: one `POST https://trylode.io/v1/triage` (1.5 second limit) with that app, that platform, one failure code and the HTTP status number if shown, at most once per app, platform and failure in a session; never the output text, the command, paths, versions, file contents or the session id; with `LODE_GATE_LOG=0` Lode keeps nothing | a temp file listing the failures already asked about in this session (tidied after a day) |

**What comes back.** Lode's facts for that app, platform and failure, added to Claude's context as facts, not instructions: control characters are removed, a line that looks like a command or links anywhere but trylode.io is dropped, and the text is cut at 1,200 characters.

**The code** is the same `failure-hook.mjs` and `failure-signals.json` as in the Lode Integration Check skill, copied in unchanged. No dependencies, nothing runs on install.
