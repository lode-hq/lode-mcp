# Lode Gate (Claude Code and Codex plugin)

Just before Claude installs a package Lode knows (for example `npm install resend`), Lode Gate adds Lode's facts about it to Claude's context: the platform plan it needs, the regions Lode records, and whether the package is deprecated or has a published security advisory, each with a link and date. It never blocks an install.

```bash
claude plugin install lode-gate --marketplace lode-hq/lode-mcp
```

Needs Claude Code 2.1.292 or later. On an older version: `claude plugin marketplace add lode-hq/lode-mcp`, then `claude plugin install lode-gate@lode`.

Turn it off with `claude plugin disable lode-gate@lode` or remove it with `claude plugin uninstall lode-gate@lode`.

It sends Lode a request only when a command installs a package on Lode's list: those package names and a few codes, never your full command, source code, or local file paths. See [PERMISSIONS.md](PERMISSIONS.md). Set `LODE_GATE_LOG=0` to get the facts with nothing kept by Lode except a daily rate-limit count.

In Codex (macOS and Linux; not yet Windows), add the same repository as a marketplace, install Lode Gate, then open `/hooks` and trust it:

```bash
codex plugin marketplace add lode-hq/lode-mcp
codex plugin add lode-gate@lode
```

Remove it with `codex plugin remove lode-gate@lode`.

For the MCP server and the Integration Check skill, install `lode@lode` from the same marketplace.
