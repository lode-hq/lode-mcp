# trylode

One command puts [Lode](https://trylode.io) in your project, so your coding agent checks source-linked integration facts (what syncs, prices, platform plans, regions, limits) before it adds, recommends or builds a third-party service.

```bash
npx trylode setup          # shows what it would add
npx trylode setup --yes    # adds it
```

No setup needed to look something up. From any folder:

```bash
npx trylode find vercel --category email-delivery   # apps for a need on a platform, ranked by fit
npx trylode check resend vercel                     # one app's facts on one platform
npx trylode triage resend vercel --symptom rate-limited   # sourced facts behind a failure
```

Also `list`, `platforms`, `stack` (this folder's apps) and `overlap`. Each fact has its source link and last-verified date. Lookups write nothing and send Lode only what you look up.

Setup adds:

1. **Lode's MCP server** to `.mcp.json` (Claude Code and VS Code's Copilot), `.cursor/mcp.json` (Grok Build), `.vscode/mcp.json` (VS Code), `.gemini/settings.json` (Gemini CLI), `.codex/config.toml` (Codex, in a trusted project), `opencode.json` (OpenCode), `.agents/mcp_config.json` (Antigravity), `.roo/mcp.json` (Roo Code), `kilo.json` or `.kilo/kilo.json` (Kilo Code) and `.zed/settings.json` (Zed, once you trust the project in Zed). Hosted, no sign-in or API key.
2. **The rules line** to `CLAUDE.md`, `AGENTS.md` (read by Codex, Copilot, OpenCode, Antigravity, Roo Code, Kilo Code and Zed), `GEMINI.md` (each created if missing; `--no-agents-md` leaves `AGENTS.md` out) and `.cursor/rules/lode.mdc` (plus `.grok/rules/lode.md` for Grok Build's terminal app when the line won't be in `AGENTS.md`). This is the step that matters most: agents reliably use a tool their instructions file tells them about.
3. **The Lode Integration Check skill** in `.claude/skills/` (Claude Code and Grok Build), `.agents/skills/` (Codex, Gemini CLI, OpenCode and Antigravity) and `.github/skills/` (VS Code's Copilot).

Already set up before 0.5.4? Run `npx trylode setup` again to add the skill for Codex, Gemini CLI and VS Code's Copilot. It adds only what is missing.

Optional (Claude Code only): Lode Gate. Running `npx trylode setup --gate --yes` adds a hook that runs just before the agent installs a package Lode knows (for example, `npm install resend`) and injects Lode's facts into the agent's context: required platform plan, recorded regions, and any SDK deprecation or published security advisory (each with a link and date). It never blocks an install and applies only to you, in this project (`.claude/settings.local.json`, kept out of git). When triggered, it sends only package names and a few codes to Lode—never your full command, source code, or local file paths. See [PERMISSIONS.md](PERMISSIONS.md) for details.

Optional (Claude Code only): the Lode failure hook. Running `npx trylode setup --triage --yes` adds a hook that runs after a shell command fails. If the output shows an integration failure Lode recognises (for example a rejected key, a rate limit or a webhook signature error from one app it knows), it adds Lode's facts about that failure to the agent's context. It never blocks and applies only to you, in this project. It reads the error on your machine and sends Lode only the app, the platform and a failure code: never the error text, your command, source code or file paths. See [PERMISSIONS.md](PERMISSIONS.md).

Undo it with `npx trylode remove --yes` (or `npx trylode remove --gate --yes` for Gate only, `npx trylode remove --triage --yes` for the failure hook only). Setup itself sends nothing to Lode. See [PERMISSIONS.md](PERMISSIONS.md).

Source: [lode-hq/lode-mcp](https://github.com/lode-hq/lode-mcp). MIT licence. Lode's data is free to use with a link per fact; see [trylode.io](https://trylode.io).
