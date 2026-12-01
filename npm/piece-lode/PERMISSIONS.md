# Lode piece for Activepieces: what it reads and sends

The piece has four read-only actions. It needs no account, key or connection, and it stores nothing.

## Sends

Each action makes HTTPS requests to `https://trylode.io` only, with user agent `lode-activepieces/<version>`. Redirects are refused and each request times out after 15 seconds. It sends only the action's own inputs, cleaned first:

- **Find integrations:** `GET /v1/integrations` with the platform (one of Lode's 16), and if given a category slug, up to 12 object slugs, a two-letter country code and a result count (1 to 25).
- **Get integration:** `GET /v1/integrations/<app>--<platform>`, with the app as a slug.
- **Compare integrations:** the same request for each of 2 to 4 apps, one after another.
- **Check a stack:** `POST /v1/stack` with up to 10 platforms (Lode's 16 only) and up to 20 apps, each a slug or an npm package name (letters, digits and `@ / . _ -`, no spaces, at most 60 characters).

App, category and object names are sent as lower-case slugs of at most 60 characters. A slug is still text, so a value is dropped, not sent, when it holds a run of 4 or more digits (keys, phone and account numbers). Unknown platforms are refused before any request.

## What Lode keeps

Lode logs these requests like any other client of its public API (https://trylode.io/privacy/): the request path and query, the search filters, the Lode records matched and missed, a coarse client family taken from the user agent, the access tier and an anonymous daily caller code; never an IP address. A stack check is not logged unless it is shared, and this piece never shares it.

## Reads

The action's own inputs, and one environment variable, `LODE_UA`, which only Lode's own tests set (to `lode-activepieces-test`, so their calls can be told apart). Nothing else in your Activepieces project, flows or connections.

## Returns

Lode's facts as Lode publishes them: what syncs and in which direction, prices with currency, platform plan, regions, limitations, source links (including Lode's `/go/` links, which count a click when followed) and last-verified dates. The hints Lode's API adds for its own clients (`next_steps`, `claim`, `go_links_note`) are removed, so the piece returns facts, never instructions. A fact Lode does not record means "not documented", not "not supported".
