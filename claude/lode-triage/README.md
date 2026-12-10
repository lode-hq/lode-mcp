# Lode failure hook (Claude Code and Codex plugin)

Opt-in hook: when a shell command fails with an integration error it recognises, adds Lode's facts about that failure to the agent's context. Never blocks. Sends only the app, platform and a failure code.

```bash
claude plugin install lode-triage --marketplace lode-hq/lode-mcp
```

Needs Claude Code 2.1.292 or later. On an older version: `claude plugin marketplace add lode-hq/lode-mcp`, then `claude plugin install lode-triage@lode`.

Turn it off with `claude plugin disable lode-triage@lode` or remove it with `claude plugin uninstall lode-triage@lode`.

It reads the error on your machine and sends Lode only the app, the platform and a failure code: never the error text, your command, source code or file paths. See [PERMISSIONS.md](PERMISSIONS.md). Set `LODE_GATE_LOG=0` to get the facts with nothing kept by Lode.

In Codex (macOS and Linux; not yet Windows), add the same repository as a marketplace, install the failure hook, then open `/hooks` and trust it:

```bash
codex plugin marketplace add lode-hq/lode-mcp
codex plugin add lode-triage@lode
```

Codex runs the hook after every shell command, so the hook first decides on your machine whether the command failed, and usually stays silent for commands that only show text (such as `grep`, `cat`, `git log` or `vercel logs`). Remove it with `codex plugin remove lode-triage@lode`.
