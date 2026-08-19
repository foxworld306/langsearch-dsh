/** langsearch-dsh invariant companion.
 *
 * Convention (official plugin template, omdsh-dev/plugin-template): every DSH
 * package may expose `./invariant` as a separate function plugin that registers
 * package-owned invariants with the host's `invariants` service.
 *
 * This package installs no invariant: it owns no event sequence or mutable data
 * relationship that the host seams do not already enforce at call time —
 * provider availability is checked by the web seam on every search
 * (`WEB_PROVIDER_*` errors), `langsearch_search` registration is a static side
 * of the plugin row, and the settings-section lifecycle is owned by
 * `@deepseek-ai/dsh-settings`. If a future revision owns such a relationship,
 * the check belongs here.
 *
 * NOTE: the current dsh host (0.1.0-rc.x) mounts no `invariants` service row in
 * any shipped bundle, so this entry is deliberately NOT referenced from
 * cordis.patch.yml. When a base profile provides the service, mount it with a
 * row naming `langsearch-dsh/invariant`.
 *
 * @module langsearch-dsh/invariant
 */

/** Full npm package name this companion reserves. */
const PACKAGE_NAME = 'langsearch-dsh';

/** Cordis companion plugin name. */
export const name = 'langsearch-invariant';

/** Services required before the companion can reserve package ownership. */
export const inject = ['invariants'];

/** Empty installer: documented above — no package-owned relationship to check. */
const install = () => {};

/**
 * Register this package's invariant companion.
 * @param ctx - Cordis context carrying the host's `invariants` service.
 * @returns the registration disposer after setup succeeds.
 */
export const apply = (ctx) => Promise.resolve(ctx.invariants.register(PACKAGE_NAME, install));
