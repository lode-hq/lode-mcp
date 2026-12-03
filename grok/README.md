# Lode plugin for Grok Build

[Lode](https://trylode.io) is an independent, source-linked database of facts about apps that integrate with **Cloudflare, Grok Build (formerly Cursor), GitHub, HubSpot, LangChain, Linear, Lovable, n8n, Netlify, QuickBooks Online, Replit, Shopify, Stripe, Supabase, Vercel and Xero**: what syncs and in which direction, prices by currency, the platform plan needed, regions and known limitations. Every fact links to the page it came from and carries a last-verified date. Rankings are never sold.

## Installation

In Grok Build, open `/plugins`, go to the Marketplace tab, search for **Lode**, and install. No account, sign-in or API key is needed.

## What you get

- **MCP server** `lode` at `https://trylode.io/mcp` (Streamable HTTP, no authentication).
- **Skill** `lode-integration-check`: when to check Lode (before recommending, comparing, installing or provisioning an integration on one of the platforms above), and a bundled script (`scripts/lode.mjs`, Node 18 or later, no dependencies) for the same lookups from the shell.

### Tools

| Tool | What it does |
| --- | --- |
| `list_ecosystems` | The platforms Lode covers and how many integrations each has |
| `find_integrations` | Apps for a platform, ranked by fit to what must sync, region and budget, with the reasons |
| `get_integration` | One app on one platform, with sources |
| `compare_integrations` | Two to four apps side by side |
| `get_vendor` | One company's integrations across platforms |
| `get_changes` | Recent changes to prices, plans and capabilities |
| `check_stack` | Lode records, platform plans and function run-time limits for the apps and platforms a project uses |
| `check_stack_overlap` | Which apps connected to one platform write the same data into it |
| `triage_integration` | Sourced facts for one kind of integration failure (app, platform and a symptom code) |
| `claim_vendor` | For a vendor's own staff: claim the company's Lode pages |
| `request_coverage`, `report_choice`, `report_error` | Short structured reports to Lode, used only when the user agrees |

The first seven only read. Each tool carries MCP annotations (`readOnlyHint` and others).

## Example prompts

- "Before you run `vercel integration add`, check Lode for Neon and Upstash: billing, plans and limits."
- "Which auth providers does Lode list for a Supabase project, and what do they cost?"
- "Compare Clerk and WorkOS on Supabase."
- "We use A2X and Synder on Xero. Do they write the same invoices?"

A fact Lode does not record means "not documented", not "not supported".

## Network endpoints and permissions

| Part | Calls | Credentials | Reads or writes on your machine |
| --- | --- | --- | --- |
| MCP server (`.mcp.json`) | `https://trylode.io/mcp?src=grok` (the `src` code only tells Lode the connection came from this listing) | none | nothing |
| Skill script (`skills/lode-integration-check/scripts/lode.mjs`) | `https://trylode.io` only: `/api/` files, `/v1/integrations`, `/v1/triage`, and `/v1/feedback/*` only when you run `request` or add `--share` | none | listed per command in [PERMISSIONS.md](skills/lode-integration-check/PERMISSIONS.md) |

- No hooks, commands, subagents, install scripts or dependencies.
- The skill's `stack` command reads only `package.json`, `requirements.txt`, `pyproject.toml`, `Gemfile`, `go.mod`, the variable names (never values) in `.env.example`, `vercel.json`, `netlify.toml` and `supabase/config.toml`, and sends what it found to Lode only with `--share`.
- The skill's `init` command writes Lode's server address into `.mcp.json` or `.cursor/mcp.json` and copies the skill into `.claude/skills/`, only inside a project folder and only with `--yes`; `init --remove --yes` undoes it.
- Lode never receives prompts, error messages, code, file contents or secrets. Feedback tools, `request` and `--share` send fixed codes, cleaned app names and Lode ids only.
- Use `https://trylode.io/mcp?log=0` as the server address to stop Lode logging your requests (only the daily rate-limit count and anything you choose to send are kept). Privacy policy: https://trylode.io/privacy/

## Licence

MIT for the files in this plugin. The data the server returns is covered by Lode's terms at [trylode.io/agents](https://trylode.io/agents/): free to use with a link to the Lode page each fact came from; copying or republishing the database, or building a competing service, needs a licence (data@trylode.io).
