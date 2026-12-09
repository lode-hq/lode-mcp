# Lode (Claude Code plugin)

Lode is an independent database of source-linked facts about apps that integrate with Xero, QuickBooks Online, HubSpot, Shopify, Stripe, Supabase, Vercel, Netlify, n8n, Lovable, Replit, Linear, GitHub, LangChain, Grok Build and Cloudflare: what syncs and which way, prices by currency, platform plans, regions and known limits, each with its source and the date it was last checked.

This plugin adds Lode's hosted MCP server (`https://trylode.io/mcp`, no sign-in or key) and the Lode Integration Check skill, so Claude checks Lode before it adds, recommends or installs a third-party service.

```bash
claude plugin install lode --marketplace lode-hq/lode-mcp
```

Needs Claude Code 2.1.292 or later. On an older version: `claude plugin marketplace add lode-hq/lode-mcp`, then `claude plugin install lode@lode`.

Claude Code connects to Lode's server when a session starts, to list its tools. Lode receives a search only when Claude makes one, and the read tools send only the search itself; the feedback tools and the skill's `--share` options are used only when you agree. See `skills/lode-integration-check/PERMISSIONS.md` and https://trylode.io/privacy/.

Optional: `lode-gate@lode` adds Lode's facts to Claude's context just before it installs a package Lode knows. This plugin doesn't switch that on; install `lode-gate` for it. (The skill can also switch it on for one project with `node lode.mjs init --gate`, and only shows the change and asks before it does.)
