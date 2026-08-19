#!/usr/bin/env node
/** Headless smoke test for browser/client.js: runs the bundle in a stubbed
 *  browser environment, exercises the module-table factory, and calls the
 *  plugin's apply() with stubbed cordis services to prove the card registers
 *  into the settings.plugin.item slot with a working inject face.
 *
 * Usage: node scripts/smoke-client.mjs
 */
import { readFileSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Script } from 'node:vm';

const here = dirname(fileURLToPath(import.meta.url));
const src = readFileSync(resolve(here, '..', 'browser', 'client.js'), 'utf8');

let captured = undefined;
globalThis.window = globalThis;
globalThis.__ModuleLoader__ = { load: (handoff) => { captured = handoff; } };
globalThis.document = {
  querySelector: () => null,
  createElement: () => ({ dataset: {} }),
  head: { appendChild: () => {} },
};
new Script(src).runInThisContext();
if (!captured) throw new Error('bundle did not register a factory');
if (captured.id !== 'langsearch-dsh') throw new Error(`unexpected module id: ${captured.id}`);

const reactStub = {
  createElement: () => null,
  useState: (init) => [typeof init === 'function' ? init() : init, () => {}],
  useEffect: () => {},
  useId: () => 'smoke',
  useRef: (init) => ({ current: init }),
  Fragment: Symbol('Fragment'),
};
function stubRequire(name) {
  if (name === 'react') return reactStub;
  if (name === '@deepseek-ai/dsh-client-ui-primitives') return { IconChevronDownOutline14: () => null };
  if (name === '@deepseek-ai/dsh-client-runtime/client') {
    return {
      createSnapshotStore: (init) => {
        const store = { value: init, set(value) { this.value = value; } };
        return store;
      },
    };
  }
  throw new Error(`unexpected require: ${name}`);
}
const exports = captured.factory(stubRequire);
if (typeof exports.apply !== 'function' || !Array.isArray(exports.inject)) throw new Error('bad plugin face');
console.log('face    exports: apply + inject', JSON.stringify(exports.inject));

// Stub cordis client context: slots, locale, connection, remote, settingsScope.
const registered = [];
const injectCalls = [];
/** When true, the credentials stub behaves like a dsh process whose launching
 *  environment supplies the key read-only (describe: writable=false, set: reject). */
let envShadowed = false;
const scope = {
  _snap: {
    status: 'ready',
    writable: true,
    value: { apiKeyEnv: 'LANGSEARCH_API_KEY', baseURL: '', timeoutMs: 30000, maxSummaryChars: 2000, tier: 'free' },
    base: {},
    user: {},
    revision: 1,
    mode: 'host',
  },
  getSnapshot: () => scope._snap,
  subscribe: () => () => {},
  set: async () => {},
  unset: async () => {},
};
const ctx = {
  effect: (fn, label) => { injectCalls.push(label); const off = fn(); return off; },
  get: (name) => {
    if (name !== 'connection') return undefined;
    return {
      api: {
        credentials: {
          describe: async ({ refs }) => ({
            result: {
              ok: true,
              value: { credentials: Object.fromEntries(refs.map((ref) => [ref, { configured: false, writable: !envShadowed }])) },
            },
          }),
          set: async () => {
            // Mirror the real web RPC: a refused credentials.set resolves with an
            // ok:false envelope (the client does not throw on business errors).
            if (envShadowed) return { rpcId: 'smoke', result: { ok: false, error: { code: 'credential-rejected', message: 'credentials-local: "LANGSEARCH_API_KEY" is supplied read-only by the launching environment, so set would be shadowed; unset it in the shell you start dsh from instead', details: { ref: 'LANGSEARCH_API_KEY' } } } };
            return { result: { ok: true, value: {} } };
          },
        },
      },
    };
  },
  locale: {
    register: () => () => {},
    bind: () => (key) => key,
    getSnapshot: () => ({ revision: 0 }),
    subscribe: () => () => {},
  },
  remote: { $on: () => () => {} },
  settingsScope: { bind: (spec) => { if (spec.namespace !== 'langsearch') throw new Error(`wrong namespace: ${spec.namespace}`); return scope; } },
  slots: {
    getVersion: () => 0,
    entries: (key) => (key === 'settings.plugin.item' ? registered : []),
    subscribe: () => () => {},
    inject: (key, fn) => {
      if (key !== 'settings.plugin.item') throw new Error(`unexpected slot: ${key}`);
      for (const item of fn()) registered.push(item);
    },
    register: (opts, component) => ({ opts, component }),
  },
};
exports.apply(ctx);
if (registered.length !== 1) throw new Error(`expected 1 slot registration, got ${registered.length}`);
const entry = registered[0];
if (entry.opts.id !== 'langsearch' || entry.opts.name !== 'settings.plugin.item' || typeof entry.component !== 'function') {
  throw new Error(`bad slot entry: ${JSON.stringify(entry.opts)}`);
}
const face = entry.opts.inject();
const expectedActions = ['edit', 'resetField', 'save', 'discard'];
for (const action of expectedActions) {
  if (typeof face[action] !== 'function') throw new Error(`missing action: ${action}`);
}
if (face.hooks?.langSearchCard?.value === undefined) throw new Error('missing langSearchCard snapshot store');
const snapshot = face.hooks.langSearchCard.value;
for (const key of ['available', 'writable', 'dirty', 'invalid', 'saving', 'failed', 'baseURL', 'tier', 'timeoutMs', 'maxSummaryChars', 'apiKey', 'apiKeyConfigured', 'apiKeyWritable', 'apiKeyRef', 'keyError']) {
  if (!(key in snapshot)) throw new Error(`missing snapshot key: ${key}`);
}
if (snapshot.tier?.text !== 'free') throw new Error(`tier field should default to free: ${JSON.stringify(snapshot.tier)}`);
if (snapshot.available !== true) throw new Error('card should be available for a ready namespace');
console.log('slot    registered id=langsearch into settings.plugin.item');
console.log('face    snapshot keys:', Object.keys(snapshot).join(', '));
console.log('effects', injectCalls.join(' | '));

// Let the async credential read settle, then re-check the snapshot.
await new Promise((resolveTimer) => setTimeout(resolveTimer, 20));
const after = face.hooks.langSearchCard.value;
if (after.apiKeyConfigured !== false || after.apiKeyWritable !== true) throw new Error(`unexpected credential state: ${JSON.stringify(after)}`);
console.log('creds   describe settled (configured=false, writable=true)');

// Env-shadow path: a dsh process whose launching environment supplies the key
// read-only must still let the user edit the field, and a rejected credentials.set
// must surface as keyError + failed (not be swallowed).
envShadowed = true;
face.edit('apiKey', 'ls-shadowed-attempt');
await face.save();
await new Promise((resolveTimer) => setTimeout(resolveTimer, 20));
const shadowedSnap = face.hooks.langSearchCard.value;
if (shadowedSnap.failed !== true) throw new Error('save should report failure while the env var shadows the credential');
if (!String(shadowedSnap.keyError).includes('supplied read-only')) throw new Error(`keyError not surfaced: ${JSON.stringify(shadowedSnap.keyError)}`);
if (shadowedSnap.apiKeyWritable !== false) throw new Error('describe after a shadowed write should report writable=false');
console.log('creds   shadowed write rejected -> keyError surfaced, failed=true');

// Once the shadow lifts (env var removed), the next save succeeds and clears the error.
envShadowed = false;
face.edit('apiKey', 'ls-final-key');
await face.save();
await new Promise((resolveTimer) => setTimeout(resolveTimer, 20));
const clearedSnap = face.hooks.langSearchCard.value;
if (clearedSnap.failed === true) throw new Error('save should succeed once the env shadow is gone');
if (clearedSnap.keyError !== '') throw new Error(`keyError should clear after a successful write: ${JSON.stringify(clearedSnap.keyError)}`);
console.log('creds   shadow lifted -> save succeeds, keyError cleared');
console.log('smoke   OK');
