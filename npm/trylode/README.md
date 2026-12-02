# trylode

One command puts [Lode](https://trylode.io) in your project, so your coding agent checks source-linked integration facts (what syncs, prices, platform plans, regions, limits) before it adds, recommends or builds a third-party service.

```bash
npx trylode setup          # shows what it would add
npx trylode setup --yes    # adds it
```

It adds:

1. **Lode's MCP server** to `.mcp.json` (Claude Code) and `.cursor/mcp.json` (Cursor). Hosted, no sign-in or API key.
2. **The rules line** to `CLAUDE.md`, `AGENTS.md` (if present) and `.cursor/rules/lode.mdc`. This is the step that matters most: agents reliably use a tool their instructions file tells them about.
3. **The Lode Integration Check skill** in `.claude/skills/`.

Optional (Claude Code only): Lode Gate. Running `npx trylode setup --gate --yes` adds a hook that runs just before the agent installs a package Lode knows (for example, `npm install resend`) and injects Lode's facts into the agent's context: required platform plan, recorded regions, and any SDK deprecation or published security advisory (each with a link and date). It never blocks an install and applies only to you, in this project (`.claude/settings.local.json`, kept out of git). When triggered, it sends only package names and a few codes to Lode—never your full command, source code, or local file paths. See [PERMISSIONS.md](PERMISSIONS.md) for details.

Undo it with `npx trylode remove --yes` (or `npx trylode remove --gate --yes` for Gate only). Setup itself sends nothing to Lode. See [PERMISSIONS.md](PERMISSIONS.md).

Source: [lode-hq/lode-mcp](https://github.com/lode-hq/lode-mcp). MIT licence. Lode's data is free to use with a link per fact; see [trylode.io](https://trylode.io).
