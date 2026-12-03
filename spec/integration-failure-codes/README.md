# Integration failure codes 1.1.0

A fixed list of 29 codes, plus `other`, for the ways an integration between an app and a platform fails: auth, plans, limits, runtime, data, webhooks, versioning, network, setup, outages and MCP connections. One failure gets exactly one code. A code names what an agent or developer **observes**, not the root cause, because the cause is often unknown when the failure happens.

The codes are meant to be shared: use them in your agent, tool, docs, issue templates or error pages, so that failures are named the same way everywhere.

Built from about 30 platform error, limits and troubleshooting pages across 16 platforms, two 2026 studies of MCP failures, and Lode's own integration tests (27-11-2026). Of 106 distinct failure types found in those sources, 100 map to a code.

## Rules

- Send the one code that names what you observe, not the root cause you suspect.
- A code is never renamed or reworded once published. New codes are added at the end and raise the minor version.
- Use `other` when nothing fits; frequent `other` traffic is how new codes are found.

Machine-readable list: [`codes.json`](codes.json).

## The codes

| Code | Group | Meaning |
|---|---|---|
| `credential-invalid` | Access and auth | The key or token is rejected from the first call |
| `token-expired` | Access and auth | It worked before; the token expired, rotated or was revoked |
| `scope-missing` | Access and auth | The credential lacks the scope or permission for this call |
| `authorize-failed` | Access and auth | The install, consent or OAuth flow cannot finish |
| `access-filtered` | Access and auth | The call succeeds but an access rule hides the data |
| `platform-plan-required` | Plan and billing | The platform's plan does not include it |
| `app-plan-required` | Plan and billing | The app's own plan does not include the integration or its API |
| `account-restricted` | Plan and billing | The account is not activated, verified, or is frozen |
| `rate-limited` | Limits and quotas | Throttled: too many requests or a daily or monthly allowance used up |
| `request-too-large` | Limits and quotas | One request is too big for the other service |
| `runtime-limit-exceeded` | Limits and quotas | The host running the code hit a duration, CPU, memory or size limit |
| `config-missing` | Runtime and environment | A needed environment variable or config value is missing |
| `package-not-found` | Runtime and environment | The package, import path or endpoint does not exist or moved |
| `package-incompatible` | Runtime and environment | The package won't build or run on this runtime or framework |
| `capability-missing` | Data and mapping | The integration doesn't move that object or direction |
| `validation-rejected` | Data and mapping | A 400, 409 or 422 on field or state errors |
| `data-mismatch` | Data and mapping | Calls succeed but the data is wrong, duplicated or summarised |
| `webhook-not-received` | Events and webhooks | Events never arrive |
| `webhook-signature-failed` | Events and webhooks | Events arrive but the signature check rejects them |
| `event-duplicate-or-out-of-order` | Events and webhooks | Events are processed twice, late or out of order |
| `api-deprecated` | Versioning and deprecation | Something that worked was deprecated, removed or changed |
| `region-unavailable` | Network and region | Not offered in that country, or the data is in another region |
| `connection-failed` | Network and region | DNS, TLS, firewall, IP version, port or connection-pool failure |
| `setup-step-missing` | Setup and configuration | A one-time dashboard or setup step was not done |
| `service-outage` | Service health | The provider is down or degraded |
| `mcp-connect-failed` | Agent and MCP connection | The agent's host can't start, reach or keep the MCP server |
| `mcp-tool-error` | Agent and MCP connection | Connected, but tools are missing, rejected, failing or time out |
| `other` | Other | None of the above |
| `connection-expired` | Access and auth | A scheduled or unattended run lost its connection: a token or grant ran out |
| `login-required-unattended` | Access and auth | A person had to sign in or pass MFA while nobody was there |

## Definitions

### `credential-invalid`

The other service rejects the credential the first time it is used. The key or token is missing, malformed, revoked, the wrong type (publishable instead of secret), or from the wrong mode or environment (test or sandbox instead of live, development instead of production). It never worked in this setup.

**Signs:** HTTP 401 on the first call, or "invalid API key", "Bad credentials", `bad_jwt`, `livemode_mismatch`. A 404 or "resource missing" on an object the agent just created in the other mode also counts.

### `token-expired`

A connection that used to work now fails authentication, because the access or refresh token expired, rotated, hit a hard lifetime cap, or was revoked by the user or the platform.

**Signs:** It worked earlier. Now there is a 401 on calls, or `invalid_grant` or `invalid_request` on refresh, `refresh_token_already_used`, or `session_expired`.

### `scope-missing`

The credential is valid, but it lacks the scope, permission or role needed for this endpoint, object or action.

**Signs:** HTTP 403. Or 401 with `insufficient_scope`. Or a 200 whose body carries `ACCESS_DENIED`. Or a message like "Resource not accessible by integration".

### `authorize-failed`

The install, consent or OAuth flow cannot finish, so no working token is ever issued. Causes: an invalid or retired scope, a redirect or callback mismatch, expired OAuth state or PKCE, an admin approval or org policy the user can't satisfy, or a remote MCP server whose OAuth sign-in fails.

**Signs:** The error comes during sign-in or install, before any API call: `invalid_scope`, "Invalid scope for client", `redirect_uri_mismatch`, `bad_oauth_state`, `flow_state_expired`, an "admin approval required" page, or an MCP client showing "Needs authentication" that never clears.

### `access-filtered`

The call succeeds, but it returns no records or fewer than exist, or a 404 for something that exists. An access rule hides the data: row-level security, the repositories or pages granted to an installation, the tenant or organisation the token is bound to, or a connection owned by another user.

**Signs:** A 200 with an empty array or short list while the data exists, or a 404 on a known resource. Inserts may fail with a policy violation.

### `platform-plan-required`

A feature, endpoint, connector or quota is not included in the platform-side plan. This covers two cases. One is the customer's subscription to the platform (Shopify Plus, HubSpot Enterprise, QuickBooks Essentials, Vercel Pro, Cloudflare Workers Paid, Replit Core). The other is the developer's own tier in the platform's developer programme (Xero developer pricing tiers, Intuit App Partner Program).

**Signs:** HTTP 501 or 403 that mentions a plan, "upgrade", "not available on your plan", or a feature missing from the UI. It also covers a connector the platform won't enable, and a hard cap on connected organisations.

### `app-plan-required`

The third-party app's own plan doesn't include the integration, API access or the object needed, so the connection is missing, greyed out or refused on the app side.

**Signs:** The integration or API toggle is absent or locked in the app, or the app's API returns 402 or 403 with a plan message. It works on a trial or a higher plan.

### `account-restricted`

The account or a capability in it is not active. It may be unverified, frozen for unpaid billing, locked, paused or flagged, so valid calls are refused until the provider's review, the owner's payment or a verification step completes.

**Signs:** HTTP 402, 423 or 403 that names the account (not a scope), `capability_not_active`, `testmode_charges_only`, "account frozen", "project paused".

### `rate-limited`

The other service throttles the caller for too many requests, too much query cost or too many concurrent calls. This covers per-second or per-minute buckets and daily or monthly allowances (the agent often can't tell them apart).

**Signs:** HTTP 429, a `Retry-After` header, `THROTTLED` or `RATELIMITED` in a 200 or 429 body, HubSpot's 423 lock, GitHub's secondary-limit 403, or Supabase `over_request_rate_limit` and `over_email_send_rate_limit`.

### `request-too-large`

The other service refuses or times out a request because it is too big or too heavy: body, URL, batch, query result, page size or tool output. Splitting the request would fix it.

**Signs:** HTTP 413, 414, 504 or 524 on a large query, "payload too large", "URI too long", "split into smaller requests", or an MCP host truncating tool output.

### `runtime-limit-exceeded`

The agent's own code, running on a hosting or compute platform (Vercel, Netlify, Supabase Edge Functions, Cloudflare Workers, Replit, Lovable), was stopped or refused because it hit that platform's run-time, CPU, memory, request-body, bundle-size, subrequest or connection-count limit.

**Signs:** The error names the host, not the other service: Vercel `FUNCTION_INVOCATION_TIMEOUT` (504) or `FUNCTION_PAYLOAD_TOO_LARGE` (413), Cloudflare Error 1102 "Worker exceeded resource limits", an "exceeded CPU" outcome, a deploy refused for bundle size, or "too many subrequests".

### `config-missing`

A required configuration value (API key variable, secret, base URL, webhook secret, project id) is absent or empty where the code runs, even though it may be set somewhere else (another environment, build time only, the wrong config file, the MCP host's own shell).

**Signs:** `undefined` or empty env var, "Missing API key", "X is not set", a value present locally but not in the deployed function, or a `NEXT_PUBLIC_` value undefined in the browser.

### `package-not-found`

The package, import path, class, CLI or endpoint the agent used does not exist, has been renamed or moved, or belongs to a different product. Installing it or importing it fails.

**Signs:** npm or PyPI 404 or E404, `ModuleNotFoundError`, `ImportError`, "cannot find module", "no exported member", or a 404 on an endpoint path that never existed.

### `package-incompatible`

The package exists but won't install, build or run here. Its version conflicts with the framework, language or other packages, or it needs APIs the runtime lacks (Node built-ins on Edge or Workers, TCP, native modules, a Python version).

**Signs:** A peer-dependency conflict, a type or build error after adding the package, "X is not implemented yet" or "not supported in the Edge runtime", a missing `node:` module, or a build that passed before the integration and fails after it.

### `capability-missing`

The integration simply doesn't do what was expected. The object, field, direction, trigger, operation or tool is not supported, or flows only one way, so nothing errors but the data never arrives or never goes back.

**Signs:** No error. The record never appears on the other side, or appears only one way. There is no setting, node operation or tool for it, or a 404 on an endpoint for that object.

### `validation-rejected`

The other service understood the request but refused its content: a required field is missing, a type or enum value is invalid, a field is unknown, the object is in the wrong state for the action, or the item is a duplicate. This includes per-item failures inside a batch that "succeeded".

**Signs:** HTTP 400, 409 or 422 with field-level errors, `VALIDATION_ERROR`, `parameter_missing`, `parameter_unknown`, `resource_already_exists`, an "invalid state" message, or a 207 Multi-Status listing failed items.

### `data-mismatch`

Data arrives without an error but is wrong. It may be mapped to the wrong field, duplicated, summarised instead of itemised, in the wrong currency, tax or timezone, missing values, filtered differently from what was asked, or silently shaped by a newer API version.

**Signs:** The calls succeed, but totals, counts, fields or records differ between the two systems, or the same record appears twice.

### `webhook-not-received`

The expected event never reaches the endpoint. The subscription may be missing or removed, the endpoint disabled, the event type not selected, delivery blocked (localhost, auth middleware, deployment protection, redirect), or the provider's delivery degraded.

**Signs:** Nothing arrives, or the provider's delivery log shows failures, non-2xx, redirects, or a "removed" or "disabled" subscription.

### `webhook-signature-failed`

Events arrive, but the endpoint's signature, HMAC or verification check rejects them. Causes: a parsed or re-serialised body, the wrong signing secret (per endpoint, per mode), clock skew, or an intent-to-receive handshake that isn't implemented.

**Signs:** The handler returns 400 or 401 on deliveries, with "No signatures found matching the expected signature", "HMAC validation failed" or "timestamp outside tolerance".

### `event-duplicate-or-out-of-order`

Events arrive more than once, out of order, or late (redelivered after a slow response), so handlers double-process or apply stale state.

**Signs:** The same event id is seen twice, an update is processed before its create, or a delivery is retried after the handler timed out.

### `api-deprecated`

Something the integration relies on (API version, endpoint, scope, token type, payload format, SDK or package) was deprecated, removed or changed by the platform or vendor, so code that used to work now fails or behaves differently.

**Signs:** It worked before a date. Now there is a 400 "version not supported", 404 or 410 on an endpoint, a sunset or deprecation header or warning, `LangChainDeprecationWarning`, or a format the parser no longer accepts.

### `region-unavailable`

The product, feature, payment method or connector isn't offered in the customer's country, or the account's data is hosted in a different region or cluster than the code addresses.

**Signs:** "Not available in your country", `country_unsupported`, a 401 or 404 from the wrong regional base URL or cluster, or HubSpot 477 Migration in Progress.

### `connection-failed`

The network or database connection can't be opened or kept. Causes: DNS, TLS version, IPv4/IPv6 mismatch, firewall or IP allowlist, a refused port, a database pooler mode mismatch (e.g. prepared statements in transaction mode), or the connection count used up.

**Signs:** `ECONNREFUSED`, `ENOTFOUND`, `ETIMEDOUT`, TLS handshake errors, 525/526/530, "prepared statement already exists", or "too many clients" and "max client connections reached".

### `setup-step-missing`

A one-time step outside the code wasn't done in a dashboard or console, so the code is right but the integration refuses. Examples of such steps: verify a sending domain, turn on custom SMTP, enable an auth provider, register a redirect URL, configure third-party auth, activate a payment method, install the marketplace app, or select event types.

**Signs:** The error names a disabled or unconfigured feature: `provider_disabled`, `signup_disabled`, `email_address_not_authorized`, `payment_method_unactivated`, "domain not verified", "app not installed". The fix is a toggle or form, not a code change.

### `service-outage`

The other service (or the platform) is down or degraded. Valid requests fail for everyone for a period, with no change on the caller's side.

**Signs:** HTTP 500, 502, 503, 521 or 523 across calls, `INTERNAL_SERVER_ERROR`, an incident on the status page, and the failure clears on its own.

### `mcp-connect-failed`

The coding agent's host can't start, reach or keep a session with an MCP server. Causes: the launch command, PATH or npx fails, stdout is polluted, the transport or URL is wrong, startup times out, or the session drops.

**Signs:** The host shows "Client closed", "✘ Failed to connect", "Connection closed", a startup timeout, or a JSON-RPC parse error on initialize. A remote server gives no answer or 404/405 at the URL.

### `mcp-tool-error`

The MCP session connects, but tools are missing (0 tools, an expected tool absent), rejected by the host (schema not accepted), or a tool call fails, returns malformed or unusable output, or times out.

**Signs:** "0 tools", "no tools found", the tool is not in `tools/list`, -32601 or -32602 errors, a schema validation error in the host, a tool timeout, or a result the host can't parse.

### `other`

A failure that fits no code above.

### `connection-expired`

A scheduled, background or agent-run job that worked before lost its connection while no person was present, because an access token, refresh token or user grant ran out, rotated or was revoked, and nobody was there to reconnect.

**Signs:** The job ran unattended (a schedule, a queue, a cron job, an agent with no user in the loop) and now gets 401, `invalid_grant`, "token expired", "refresh token is invalid" or "reconnect your account", often after a fixed number of days.

### `login-required-unattended`

A scheduled, background or agent-run job stopped because a person had to sign in, approve a device, solve a challenge or pass multi-factor authentication, and no person was there.

**Signs:** The run halts at a sign-in page, an MFA or one-time-code prompt, a device approval, a CAPTCHA or "interactive login required", with no error from the API itself.

## When two codes could fit

| Pair | Rule |
|---|---|
| credential-invalid vs token-expired | Did it ever work with this credential? Never: credential-invalid. It worked and then stopped: token-expired. |
| credential-invalid vs scope-missing | 401 on every call, whatever the endpoint: credential-invalid. Some endpoints work and this one gives 403, `insufficient_scope` or `ACCESS_DENIED`: scope-missing. |
| scope-missing vs authorize-failed | Did the flow give a token? Yes, but a call is refused: scope-missing. No token, the flow itself errors: authorize-failed. |
| scope-missing vs access-filtered | An explicit denial (403 or ACCESS_DENIED): scope-missing. Success with empty or short results, or a 404 on a known item: access-filtered. |
| access-filtered vs capability-missing | Does the data exist on the other side but the caller can't see it? access-filtered. Does the integration never move that data at all? capability-missing. |
| platform-plan-required vs app-plan-required | Whose subscription would the fix change? The platform's (Shopify, HubSpot, Xero, Vercel, Cloudflare, Replit, including the developer's platform programme tier): platform. The third-party app's: app. |
| platform-plan-required vs account-restricted | Would paying for a higher plan fix it? platform-plan-required. Is the account itself blocked (unverified, frozen, locked, paused) whatever the plan? account-restricted. |
| account-restricted vs setup-step-missing | Can the agent's user fix it now with a toggle or form? setup-step-missing. Does it need the provider's review, a payment or identity verification? account-restricted. |
| rate-limited vs request-too-large | Too many calls, so slowing down fixes it: rate-limited. One call too big or heavy, so splitting it fixes it: request-too-large. |
| request-too-large vs runtime-limit-exceeded | Who refused? The other service's API: request-too-large. The host running the agent's code (Vercel, Netlify, Cloudflare, Supabase Edge, Replit, Lovable): runtime-limit-exceeded. |
| rate-limited vs service-outage | 429, `THROTTLED` or `Retry-After` aimed at this caller: rate-limited. 5xx for everyone, often with a status-page incident: service-outage. A 502/504 that clears once load drops is service-outage, unless the docs tie it to request size (then request-too-large). |
| package-not-found vs package-incompatible | Does the package or import path exist? No: not-found. Yes, but install, build or run fails: incompatible. |
| package-incompatible vs api-deprecated | A package that never worked in this setup: incompatible. Something that worked until the vendor changed or removed it: api-deprecated. |
| config-missing vs credential-invalid | The variable is absent or empty where the code runs: config-missing. A value is present but the service rejects it: credential-invalid. |
| config-missing vs setup-step-missing | Missing in the agent's code or deploy config (env vars, files): config-missing. Missing in the provider's dashboard: setup-step-missing. |
| data-mismatch vs capability-missing | Data moves but is wrong: data-mismatch. Data doesn't move at all, or only one way: capability-missing. |
| data-mismatch vs api-deprecated | Send api-deprecated when the agent knows the change is dated (a version floor, a removed field). Send data-mismatch when it only sees wrong data. |
| validation-rejected vs data-mismatch | The service said no (4xx or a 207 item error): validation-rejected. The service said yes but the result is wrong: data-mismatch. |
| webhook-not-received vs webhook-signature-failed | Look at the handler's own logs. No request at all: not-received. Requests arrive and the handler rejects them: signature-failed. |
| webhook-signature-failed vs event-duplicate-or-out-of-order | Rejected deliveries: signature-failed. Accepted deliveries processed twice or in the wrong order: duplicate-or-out-of-order. |
| region-unavailable vs connection-failed | A refusal naming country, region, cluster or hosting location: region. No connection at all (DNS, TLS, IP, refused, pool): connection-failed. |
| mcp-connect-failed vs authorize-failed | The host can't start or reach the server: mcp-connect-failed. It reaches the server and the server asks for sign-in that doesn't complete: authorize-failed. |
| mcp-connect-failed vs mcp-tool-error | Did `initialize` succeed? No: connect-failed. Yes, but tools are missing or fail: tool-error. |
| token-expired vs connection-expired | Was a person present when it stopped working? A run with nobody there (scheduled, background, agent): connection-expired. A person using it: token-expired. |
| authorize-failed vs login-required-unattended | Is someone setting it up now? The flow can't finish while a person is there: authorize-failed. A run with nobody there stops at a sign-in, MFA or approval: login-required-unattended. |
| mcp-tool-error vs product codes | When a tool call fails because of the product behind it (a 429, a 403 scope, a missing object), send the product code. Send mcp-tool-error only for faults in the MCP layer itself. |

## Using the codes with Lode (optional)

Lode's Integration Triage takes an app, a platform and one of these codes, and answers with sourced facts that explain that kind of failure for that pair: plan requirements, documented limitations, run-time limits, platform rules, regions, setup steps and recent status-page incidents. It never takes error text, logs or code.

- MCP: tool `triage_integration` on `https://trylode.io/mcp` (no key).
- HTTP: `POST https://trylode.io/v1/triage` with `{"app": "...", "platform": "...", "symptom": "<code>"}`.

What Lode keeps from each call is set out at https://trylode.io/privacy/.

## Licence

The codes, definitions and rules in this folder are licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Credit: "Integration failure codes by Lode (https://trylode.io), CC BY 4.0". The rest of this repository keeps its own licence.
