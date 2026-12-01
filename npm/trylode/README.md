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

Undo it with `npx trylode remove --yes`. Setup sends nothing to Lode. See [PERMISSIONS.md](PERMISSIONS.md).

Source: [lode-hq/lode-mcp](https://github.com/lode-hq/lode-mcp). MIT licence. Lode's data is free to use with a link per fact; see [trylode.io](https://trylode.io).
