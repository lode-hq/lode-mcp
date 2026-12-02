# Lode failure hook (Claude Code plugin)

Opt-in hook: when a shell command fails with an integration error it recognises, adds Lode's facts about that failure to the agent's context. Never blocks. Sends only the app, platform and a failure code.

```bash
claude plugin marketplace add lode-hq/lode-mcp
claude plugin install lode-triage@lode
```

Turn it off with `claude plugin disable lode-triage@lode` or remove it with `claude plugin uninstall lode-triage@lode`.

It reads the error on your machine and sends Lode only the app, the platform and a failure code: never the error text, your command, source code or file paths. See [PERMISSIONS.md](PERMISSIONS.md). Set `LODE_GATE_LOG=0` to get the facts with nothing kept by Lode.
