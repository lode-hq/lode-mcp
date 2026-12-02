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

**Optional, Claude Code only: Lode Gate.** `npx trylode setup --gate --yes` also adds a hook that, just before the agent installs a package Lode knows (for example `npm install resend`), adds Lode's facts about it to the agent's context: the platform plan it needs, the regions Lode records, and whether the SDK is deprecated or has a published security advisory, each with a link and date. It never blocks an install and is only for you (`.claude/settings.local.json`, kept out of git). When it runs it sends Lode the package names and a few codes, never your command, code or paths; see [PERMISSIONS.md](PERMISSIONS.md).

Undo it with `npx trylode remove --yes` (or `npx trylode remove --gate --yes` for Gate only). Setup itself sends nothing to Lode. See [PERMISSIONS.md](PERMISSIONS.md).

Source: [lode-hq/lode-mcp](https://github.com/lode-hq/lode-mcp). MIT licence. Lode's data is free to use with a link per fact; see [trylode.io](https://trylode.io).
