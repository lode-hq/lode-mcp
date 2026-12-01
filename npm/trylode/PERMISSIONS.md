# trylode: what it reads, writes and sends

`npx trylode setup` and `npx trylode remove` run the Lode Integration Check skill's `init` command. They run only inside a project folder (one with `.git`, `package.json` or a similar marker), never in your home folder or the root.

## Writes (only with `--yes`; without it, nothing is written)

- `.mcp.json`: one `"lode"` server entry, `https://trylode.io/mcp?src=setup`. Other entries are unchanged.
- `.cursor/mcp.json`: the same entry for Cursor.
- `CLAUDE.md` (created if missing) and `AGENTS.md` (only if it already exists): one marked block with the Lode rules line, added at the end. Nothing else in the file changes.
- `.cursor/rules/lode.mdc`: the rules line as a Cursor rule.
- `.claude/skills/lode-integration-check/`: a copy of the Lode Integration Check skill.
- `.claude/lode-init.json`: a note of what was added, so `remove` can undo exactly that.

`--no-rules` leaves the rules line out. `--client claude` or `--client cursor` writes for one client only.

## Reads

Only the files above, to see what is already there. It never follows links, never edits a file it can't parse or couldn't write back exactly (a repeated key, or a number JSON can't keep exactly), and refuses files that are links, hard links, larger than 1 MB or not plain UTF-8.

## Sends

Nothing. Setup and remove make no network requests. The `?src=setup` code in the server address only tells Lode, when your agent later connects, that the connection came from this command. The skill it copies sends requests to Lode only when your agent uses it; what it sends is in `skill/PERMISSIONS.md`.

## Removes

`npx trylode remove --yes` takes out only the entries, blocks, rule file and skill copy that setup added, and deletes a file only when nothing else is left in it.
