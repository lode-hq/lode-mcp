# Installing the Lode MCP server

Lode is a **hosted** MCP server. There is nothing to clone, build or install, and no API key is needed for normal use.

- **Endpoint:** `https://trylode.io/mcp`
- **Transport:** Streamable HTTP
- **Authentication:** none

## Cline

Add this entry to `cline_mcp_settings.json` (Cline > MCP Servers > Configure MCP Servers), keeping any servers already there:

```json
{
  "mcpServers": {
    "lode": {
      "type": "streamableHttp",
      "url": "https://trylode.io/mcp?src=cline",
      "disabled": false,
      "autoApprove": []
    }
  }
}
```

Save the file. Cline connects straight away, and Lode should show as connected with 13 tools. Or, in the Cline panel: MCP Servers > Remote Servers, name `lode`, URL `https://trylode.io/mcp?src=cline`, transport Streamable HTTP. (The `src` code only tells Lode the connection came from Cline's listing.)

Do not run `npm install`, `npx` or `git clone` for Lode. This repository holds configuration and an optional agent skill, not a server to run locally.

## Check it works

Ask: "Use Lode to list the platforms it covers." Cline should call `list_ecosystems` and return Cloudflare, Grok Build (formerly Cursor), GitHub, HubSpot, LangChain, Linear, Lovable, n8n, Netlify, QuickBooks Online, Replit, Shopify, Stripe, Supabase, Vercel and Xero.

## Notes for the agent

- Leave `autoApprove` empty unless the user asks otherwise. These seven tools only read: `list_ecosystems`, `find_integrations`, `get_integration`, `compare_integrations`, `get_vendor`, `get_changes` and `check_stack`. The other six send something to Lode:
  - `request_coverage`, `report_choice` and `report_error`: short, structured reports. Use them only when the user agrees.
  - `triage_integration`: keeps the app, the platform and the symptom code, never error messages or code.
  - `check_stack_overlap`: keeps the stack only with `share: true`.
  - `claim_vendor`: only for a vendor's own staff claiming their company's pages.
- To stop Lode logging requests, use `https://trylode.io/mcp?log=0` as the URL. Only the daily rate-limit count and anything the user chooses to send are kept.
- Free for personal and low-volume use (about 300 requests a day without a key). For higher volume, an optional key goes in an `Authorization: Bearer` header; see https://trylode.io/data-access/.
- If the connection fails, check `https://trylode.io/v1/health` and retry. Do not install any package.

## Optional: a rules line

To have the agent check Lode before it adds any integration, add the snippet in [`agents/AGENTS.md`](agents/AGENTS.md) to the project's instructions file. It uses `https://trylode.io/mcp?src=rules`.
