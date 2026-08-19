/** LangSearch web search provider and model-facing tool for DeepSeek Harness.
 *
 * The plugin registers its section in the `langsearch` settings namespace
 * (editable from Settings → Plugins in the Web GUI), resolves the API key per
 * request — a literal `apiKey` wins over the credential reference — and
 * re-reads every setting on change, so GUI edits apply without a restart.
 *
 * @module langsearch-dsh
 */
import { credentialRef } from '@deepseek-ai/dsh-credentials';
import { installSettingsSection, settingsNamespace } from '@deepseek-ai/dsh-settings';
import z from '@deepseek-ai/schemastery';
import { LANGSEARCH_DEFAULT_BASE_URL, LANGSEARCH_DEFAULT_TIER, LANGSEARCH_TIER_LIMITS, LangSearchClient } from './client.js';
import { LANGSEARCH_PROVIDER_ID, LangSearchProvider } from './provider.js';
import { DEFAULT_MAX_SUMMARY_CHARS, DEFAULT_TOOL_TIMEOUT_MS, registerLangSearchTool } from './tools.js';

export { LANGSEARCH_DEFAULT_BASE_URL, LANGSEARCH_DEFAULT_TIER, LANGSEARCH_TIER_LIMITS, LangSearchClient, LangSearchClientError, LANGSEARCH_SEARCH_PATH, LANGSEARCH_CLIENT_ID } from './client.js';
export { LANGSEARCH_PROVIDER_ID, LangSearchProvider, mapLangSearchResult } from './provider.js';
export {
  LANGSEARCH_SEARCH_TOOL_NAME,
  DEFAULT_MAX_SUMMARY_CHARS,
  DEFAULT_TOOL_TIMEOUT_MS,
  LANGSEARCH_FRESHNESS_VALUES,
  parseLangSearchArgs,
  formatLangSearchOutput,
  registerLangSearchTool,
} from './tools.js';

/** Cordis plugin name used in loader diagnostics. */
export const name = 'web-search-langsearch';
/** Capability seams required by the provider and the tool. */
export const inject = ['web', 'credentials', 'tools', 'systemPrompt'];

const DEFAULT_API_KEY_ENV = 'LANGSEARCH_API_KEY';
/** Settings namespace carrying this provider's endpoint, timeouts, and key reference (served to the Web settings page). */
export const LANGSEARCH_SETTINGS_NAMESPACE = settingsNamespace('langsearch');

/** Plugin configuration (validated by the cordis loader before `apply`). */
export const Config = z.object({
  /** Literal API key. Never crosses the settings wire; a credential reference is preferred. */
  apiKey: z.string().role('secret'),
  /** Credential reference holding the LangSearch API key. */
  apiKeyEnv: z.string().role('credential-ref').default(DEFAULT_API_KEY_ENV),
  /** API origin override (default https://api.langsearch.com). The default matters:
   * the settings section materializes schema defaults, and the client reads the
   * section's baseURL directly — without one the provider reports unavailable.
   * `.min(1)` keeps a user-saved blank string from bypassing the default
   * (schema defaults only apply to `undefined`). */
  baseURL: z.string().min(1).default(LANGSEARCH_DEFAULT_BASE_URL),
  /** Rate-limit tier of the LangSearch account (https://docs.langsearch.com/limits/api-limits).
   * Drives the client-side pacing gate; `free` paces the strictest and is safe
   * for any account. */
  tier: z.union([
    z.const('free'),
    z.const('tier1'),
    z.const('tier2'),
    z.const('tier3'),
  ]).default(LANGSEARCH_DEFAULT_TIER),
  /** Cooperative tool-call and HTTP timeout budget in milliseconds. */
  timeoutMs: z.number().step(1).min(1).default(DEFAULT_TOOL_TIMEOUT_MS),
  /** Register the model-facing `langsearch_search` tool (effective on restart). */
  toolEnabled: z.boolean().default(true),
  /** Per-result long-summary cap for tool output; 0 disables summaries. */
  maxSummaryChars: z.number().step(1).min(0).default(DEFAULT_MAX_SUMMARY_CHARS),
});

/** Resolve defaults and reject self-contained configuration errors before registration. */
export function resolveConfig(config) {
  const apiKey = typeof config.apiKey === 'string' ? config.apiKey.trim() : '';
  const apiKeyEnv = (config.apiKeyEnv ?? DEFAULT_API_KEY_ENV).trim();
  if (apiKeyEnv.length === 0) throw new Error('apiKeyEnv must be a non-empty credential reference');
  const baseURL = (config.baseURL ?? LANGSEARCH_DEFAULT_BASE_URL).trim();
  let parsed;
  try {
    parsed = new URL(baseURL);
  } catch {
    throw new Error('baseURL must be an absolute URL');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('baseURL must use HTTP or HTTPS');
  }
  if (parsed.username.length > 0 || parsed.password.length > 0) {
    throw new Error('baseURL must not contain credentials');
  }
  const timeoutMs = config.timeoutMs ?? DEFAULT_TOOL_TIMEOUT_MS;
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1) {
    throw new Error('timeoutMs must be a positive integer');
  }
  const maxSummaryChars = config.maxSummaryChars ?? DEFAULT_MAX_SUMMARY_CHARS;
  if (!Number.isSafeInteger(maxSummaryChars) || maxSummaryChars < 0) {
    throw new Error('maxSummaryChars must be a non-negative integer');
  }
  const tier = typeof config.tier === 'string' && config.tier in LANGSEARCH_TIER_LIMITS
    ? config.tier
    : LANGSEARCH_DEFAULT_TIER;
  return {
    apiKey,
    apiKeyEnv,
    baseURL,
    timeoutMs,
    toolEnabled: config.toolEnabled ?? true,
    maxSummaryChars,
    tier,
  };
}

/** Non-throwing live view over a resolved section; falls back to defaults on bad values. */
function liveView(section) {
  const apiKey = typeof section.apiKey === 'string' ? section.apiKey.trim() : '';
  const apiKeyEnv = typeof section.apiKeyEnv === 'string' && section.apiKeyEnv.trim().length > 0
    ? section.apiKeyEnv.trim()
    : DEFAULT_API_KEY_ENV;
  const rawBaseURL = typeof section.baseURL === 'string' ? section.baseURL.trim() : '';
  const baseURL = rawBaseURL.length > 0 ? rawBaseURL : LANGSEARCH_DEFAULT_BASE_URL;
  const timeoutMs = Number.isSafeInteger(section.timeoutMs) && section.timeoutMs >= 1
    ? section.timeoutMs
    : DEFAULT_TOOL_TIMEOUT_MS;
  const maxSummaryChars = Number.isSafeInteger(section.maxSummaryChars) && section.maxSummaryChars >= 0
    ? section.maxSummaryChars
    : DEFAULT_MAX_SUMMARY_CHARS;
  const tier = typeof section.tier === 'string' && section.tier in LANGSEARCH_TIER_LIMITS
    ? section.tier
    : LANGSEARCH_DEFAULT_TIER;
  return {
    apiKey,
    apiKeyEnv,
    baseURL,
    timeoutMs,
    toolEnabled: section.toolEnabled ?? true,
    maxSummaryChars,
    tier,
  };
}

/**
 * Register the LangSearch search provider with the web seam, its `langsearch`
 * settings section (surfaced on the Web GUI's Plugins page), and — when
 * enabled at activation — the `langsearch_search` tool. The provider is
 * registered even when no key is configured: search then fails at execution
 * time with a credential error that names the reference to configure.
 */
export function apply(ctx, config) {
  const resolved = resolveConfig(config);
  let current = () => liveView(config);
  installSettingsSection(ctx, LANGSEARCH_SETTINGS_NAMESPACE, Config, config, {
    setSource: (source) => {
      current = source;
    },
    onChange: () => {},
  });
  const client = new LangSearchClient({
    resolveApiKey: async () => {
      const view = current();
      // The resolved settings section only materializes schema defaults; the
      // secret `apiKey` field has none, so it is absent unless a literal key
      // was configured. Treat absence as "no literal" instead of throwing.
      const literal = typeof view.apiKey === 'string' ? view.apiKey.trim() : '';
      if (literal.length > 0) return literal;
      const ref = credentialRef(view.apiKeyEnv);
      return (await ctx.credentials.resolve(ref))?.value;
    },
    get apiKeyReference() {
      return current().apiKeyEnv;
    },
    get baseURL() {
      return current().baseURL;
    },
    /** Live pacing rate from the configured tier (hot via the settings section). */
    get requestsPerSecond() {
      return LANGSEARCH_TIER_LIMITS[current().tier].qps;
    },
    get timeoutMs() {
      return current().timeoutMs;
    },
  });
  ctx.web.registerSearchProvider(new LangSearchProvider(client));
  if (resolved.toolEnabled) {
    registerLangSearchTool(ctx, client, {
      get timeoutMs() {
        return current().timeoutMs;
      },
      get maxSummaryChars() {
        return current().maxSummaryChars;
      },
    });
  }
}
