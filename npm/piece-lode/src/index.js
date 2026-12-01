'use strict';
// Lode piece for Activepieces (LOD-245, Paul approved 29-11-2026). Four read-only actions over Lode's public API, which
// needs no account or key: find integrations, get one integration, compare 2 to 4, check a stack. Each sends only the
// values the flow gives it (platform, app slug, category, region, needs, app list), as user agent lode-activepieces.
// It returns Lode's facts as Lode publishes them, with source links and last-verified dates; never instructions.
// Every Activepieces piece is also an MCP tool for Activepieces agents, so the AI descriptions say when to call it.
const { createPiece, createAction, Property, PieceAuth } = require('@activepieces/pieces-framework');

const BASE = 'https://trylode.io';
const VERSION = '0.1.0';
// Lode's own tests set LODE_UA=lode-activepieces-test so their calls can be told apart from real ones (not yet left out
// of Lode's figures: that is a change to Lode's logging, waiting for Paul). No other value is accepted.
const UA = process.env.LODE_UA === 'lode-activepieces-test' ? `lode-activepieces-test/${VERSION}` : `lode-activepieces/${VERSION} (+https://trylode.io/agents/)`;
// Lode's live platforms (the API answers for these only). Kept equal to Lode's list by a test in lode-hq/Lode.
const PLATFORMS = ['cloudflare', 'cursor', 'github', 'hubspot', 'langchain', 'linear', 'lovable', 'n8n', 'netlify', 'quickbooks-online', 'replit', 'shopify', 'stripe', 'supabase', 'vercel', 'xero'];
const platformOptions = { disabled: false, options: PLATFORMS.map((p) => ({ label: p, value: p })) };

// Inputs are cleaned before they leave the flow: lower-case slugs only. Anything with a run of 4 or more digits is
// dropped (keys, phone and account numbers), as Lode's own site search does.
const DIGITS = /\d{4,}/;
const slug = (s) => { const v = String(s ?? '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 60).replace(/^-+|-+$/g, ''); return DIGITS.test(v) ? '' : v; };
// Stack apps may also be npm package names (@clerk/nextjs), which Lode's stack check resolves; no spaces, 60 characters.
const pkg = (s) => { const v = String(s ?? '').trim().toLowerCase(); return /^[a-z0-9@][a-z0-9@/._-]{0,59}$/.test(v) && !DIGITS.test(v) ? v : ''; };
const platformOf = (p) => {
  if (typeof p === 'string' && PLATFORMS.includes(p)) return p;
  const shown = typeof p === 'string' ? `"${p.slice(0, 40)}"` : `a ${Array.isArray(p) ? 'list' : typeof p}`;
  throw new Error(`Unknown platform ${shown}. Lode covers: ${PLATFORMS.join(', ')}.`);
};
const list = (v, max, clean = slug) => [...new Set((Array.isArray(v) ? v : String(v ?? '').split(',')).map(clean).filter(Boolean))].slice(0, max);
// Lode's API answers also carry hints for Lode's own clients (next steps, claim prompts). The piece returns facts only.
const HINTS = ['next_steps', 'go_links_note', 'claim'];
const factsOnly = (body) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return body;
  const out = { ...body };
  for (const k of HINTS) delete out[k];
  if (Array.isArray(out.results)) out.results = out.results.map((r) => { if (!r || typeof r !== 'object') return r; const c = { ...r }; for (const k of HINTS) delete c[k]; return c; });
  return out;
};

async function call(path, init = {}) {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: { 'user-agent': UA, accept: 'application/json', ...(init.body ? { 'content-type': 'application/json' } : {}) },
    redirect: 'error',
    signal: AbortSignal.timeout(15000),
  });
  const text = await res.text();
  let body; try { body = JSON.parse(text); } catch { body = null; }
  if (res.status === 404) return { found: false, status: 404, note: 'Lode has no record of this. That means it is not documented by Lode, not that it is unsupported.' };
  if (!res.ok || body == null) throw new Error(`Lode answered ${res.status}${body?.message ? `: ${String(body.message).slice(0, 200)}` : ''}`);
  return factsOnly(body);
}

const findIntegrations = createAction({
  name: 'find_integrations',
  displayName: 'Find integrations',
  description: 'Apps that integrate with a platform, ranked for fit, with source-linked facts (what syncs, price, plan, regions).',
  audience: 'both',
  aiMetadata: { description: "Use before recommending or adding a third-party service on a platform: returns Lode's source-linked facts on apps that integrate with it, ranked by fit. A missing fact means not documented, not unsupported. Read-only.", idempotent: true },
  props: {
    platform: Property.StaticDropdown({ displayName: 'Platform', required: true, options: platformOptions }),
    category: Property.ShortText({ displayName: 'Category', description: 'For example email-delivery, authentication, background-jobs.', required: false }),
    needs: Property.ShortText({ displayName: 'Must sync', description: 'Comma-separated objects that must sync, for example invoices,contacts.', required: false }),
    region: Property.ShortText({ displayName: 'Country', description: 'Two-letter country code, for example AU.', required: false }),
    limit: Property.Number({ displayName: 'Results', required: false, defaultValue: 10 }),
  },
  async run({ propsValue }) {
    const q = new URLSearchParams({ ecosystem: platformOf(propsValue.platform) });
    if (propsValue.category) q.set('category', slug(propsValue.category));
    const needs = list(propsValue.needs, 12); if (needs.length) q.set('needs', needs.join(','));
    const region = String(propsValue.region ?? '').trim();
    const regionOk = /^[A-Za-z]{2}$/.test(region); if (regionOk) q.set('region', region.toUpperCase());
    q.set('limit', String(Math.min(25, Math.max(1, Math.trunc(Number(propsValue.limit)) || 10))));
    const body = await call(`/v1/integrations?${q}`);
    return region && !regionOk ? { ...body, region_ignored: 'Country must be a two-letter code such as AU; this search ran without one.' } : body;
  },
});

const getIntegration = createAction({
  name: 'get_integration',
  displayName: 'Get integration',
  description: "Lode's facts for one app on one platform: what syncs and in which direction, prices, platform plan, regions, limits, sources and dates.",
  audience: 'both',
  aiMetadata: { description: "Use to check one app's integration with a platform before adding or recommending it. Returns sourced facts with last-verified dates. Read-only.", idempotent: true },
  props: {
    app: Property.ShortText({ displayName: 'App', description: 'App name or slug, for example resend.', required: true }),
    platform: Property.StaticDropdown({ displayName: 'Platform', required: true, options: platformOptions }),
  },
  async run({ propsValue }) {
    const app = slug(propsValue.app); if (!app) throw new Error('Give an app name.');
    return call(`/v1/integrations/${encodeURIComponent(`${app}--${platformOf(propsValue.platform)}`)}`);
  },
});

const compareIntegrations = createAction({
  name: 'compare_integrations',
  displayName: 'Compare integrations',
  description: "Lode's facts for 2 to 4 apps on the same platform, side by side.",
  audience: 'both',
  aiMetadata: { description: 'Use to choose between 2 to 4 apps on one platform: returns each one\'s sourced facts. Lode never ranks for money; a missing fact means not documented. Read-only.', idempotent: true },
  props: {
    apps: Property.ShortText({ displayName: 'Apps', description: 'Comma-separated, 2 to 4, for example resend,postmark.', required: true }),
    platform: Property.StaticDropdown({ displayName: 'Platform', required: true, options: platformOptions }),
  },
  async run({ propsValue }) {
    const platform = platformOf(propsValue.platform);
    const apps = list(propsValue.apps, 4);
    if (apps.length < 2) throw new Error('Give 2 to 4 apps.');
    const results = [];
    for (const app of apps) results.push({ app, record: await call(`/v1/integrations/${encodeURIComponent(`${app}--${platform}`)}`) });
    return { platform, results };
  },
});

const checkStack = createAction({
  name: 'check_stack',
  displayName: 'Check a stack',
  description: 'For the apps and platforms a project uses: Lode records, platform plans needed, overlaps and function run-time limits.',
  audience: 'both',
  aiMetadata: { description: 'Use when you know the apps and platforms a project already uses: lists the Lode records for them, the platform plans they need, overlapping apps and run-time limits. Read-only.', idempotent: true },
  props: {
    platforms: Property.StaticMultiSelectDropdown({ displayName: 'Platforms', required: true, options: platformOptions }),
    apps: Property.ShortText({ displayName: 'Apps', description: 'Comma-separated app or npm package names, up to 20, for example clerk,@supabase/supabase-js.', required: true }),
  },
  async run({ propsValue }) {
    const platforms = [...new Set((Array.isArray(propsValue.platforms) ? propsValue.platforms : String(propsValue.platforms ?? '').split(',')).map((p) => (typeof p === 'string' ? p.trim().toLowerCase() : p)).filter((p) => p !== '').map(platformOf))].slice(0, 10);
    const apps = list(propsValue.apps, 20, pkg);
    if (!platforms.length || !apps.length) throw new Error('Give at least one platform and one app.');
    return call('/v1/stack', { method: 'POST', body: JSON.stringify({ platforms, apps }) });
  },
});

const lode = createPiece({
  displayName: 'Lode',
  description: 'Source-linked facts on apps that integrate with Stripe, Supabase, Vercel, Shopify, HubSpot, Xero and 10 more platforms. No account or key.',
  minimumSupportedRelease: '0.82.0',
  logoUrl: 'https://trylode.io/brand/lode-icon-dark-512.png',
  auth: PieceAuth.None(),
  categories: ['DEVELOPER_TOOLS'],
  authors: ['lode-hq'],
  actions: [findIntegrations, getIntegration, compareIntegrations, checkStack],
  triggers: [],
});

module.exports = { lode, PLATFORMS, slug, pkg, list, factsOnly, UA };
