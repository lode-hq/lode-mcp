# Lode for Activepieces

[Lode](https://trylode.io) is an independent, source-linked database of facts about apps that integrate with Xero, QuickBooks Online, HubSpot, Shopify, Stripe, Supabase, Vercel, Netlify, n8n, Lovable, Replit, Linear, GitHub, LangChain, Grok Build (formerly Cursor) and Cloudflare. Every fact cites a source and carries a last-verified date.

This piece puts Lode in your flows and in your Activepieces agents' tools. It is read-only and needs no account or key.

## Actions

| Action | What it returns |
|---|---|
| Find integrations | Apps that integrate with a platform, ranked for fit, filtered by category, objects that must sync and country |
| Get integration | One app on one platform: what syncs and in which direction, prices, platform plan, regions, limitations, sources |
| Compare integrations | 2 to 4 apps on the same platform, side by side |
| Check a stack | For the apps and platforms a project uses: Lode records, platform plans needed, overlaps and function run-time limits |

A fact Lode does not record means "not documented", not "not supported". Rankings are never sold.

## Install

In Activepieces: **Settings → My Pieces → Install Piece**, package `trylode-activepieces`.

## Limits

Without a key, Lode's API allows 300 requests a day per caller. On Activepieces Cloud many flows may share one outgoing address, and so one daily allowance; a compare uses one request per app.

## Permissions

See [PERMISSIONS.md](PERMISSIONS.md): what it sends, and to where.

## Licence

Code: MIT. Lode's data is free to use with a link per fact; copying or republishing the database, or building a competing service, needs a licence (https://trylode.io/about/).
