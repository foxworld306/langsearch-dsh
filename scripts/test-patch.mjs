#!/usr/bin/env node
/** Self-contained tests for patches/apply-settings-namespace.mjs (no installed
 *  dsh required): the canonical convergence must hold for pristine trees,
 *  legacy dirty patches, already-canonical trees, both quote styles, both
 *  line-ending styles, and the fail-loud path.
 *
 * Usage: node scripts/test-patch.mjs
 */
import { patchSource } from '../patches/apply-settings-namespace.mjs';

let failures = 0;
function check(label, cond) {
  if (cond) console.log('ok  ', label);
  else { console.log('FAIL', label); failures++; }
}

// Minimal fixture shapes mirror the rc.6 host files:
//   lib/index.js         — double quotes, one element per line, no trailing comma
//   lib/types/api-proxy.js — single quotes, one element line, trailing comma
const PRISTINE_IDX = 'const WEB_SETTINGS_NAMESPACES = [\n\t"agent-loop",\n\t"shell",\n\t"web-search-deepseek"\n];\nrest';
const PRISTINE_API = "const WEB_SETTINGS_NAMESPACES = [\n    'agent-loop', 'shell', 'web-search-deepseek',\n];\nrest";
// Legacy script output: entry jammed onto the previous line + stray newline.
const DIRTY_IDX = 'const WEB_SETTINGS_NAMESPACES = [\n\t"agent-loop",\n\t"shell",\n\t"web-search-deepseek",\t"langsearch",\n\n];\nrest';
const DIRTY_API = "const WEB_SETTINGS_NAMESPACES = [\n    'agent-loop', 'shell', 'web-search-deepseek',\t\"langsearch\",\n\n];\nrest";
const CLEAN_IDX = 'const WEB_SETTINGS_NAMESPACES = [\n\t"agent-loop",\n\t"shell",\n\t"web-search-deepseek",\n\t"langsearch"\n];\nrest';
const CLEAN_API = "const WEB_SETTINGS_NAMESPACES = [\n    'agent-loop', 'shell', 'web-search-deepseek',\n    'langsearch'\n];\nrest";

// Pristine -> patched -> canonical form.
let [out, state] = patchSource(PRISTINE_IDX, '"');
check('index pristine -> patched', state === 'patched');
check('index pristine converges to canonical', out === CLEAN_IDX);
[, state] = patchSource(PRISTINE_API, "'");
check('api pristine -> patched', state === 'patched');
let apiOut;
[apiOut] = patchSource(PRISTINE_API, "'");
check('api pristine converges to canonical', apiOut === CLEAN_API);

// Canonical -> present, byte-identical (idempotent).
[out, state] = patchSource(CLEAN_IDX, '"');
check('index canonical -> present', state === 'present' && out === CLEAN_IDX);
[out, state] = patchSource(CLEAN_API, "'");
check('api canonical -> present', state === 'present' && out === CLEAN_API);

// Legacy dirty -> normalized -> same canonical form as a fresh patch.
[out, state] = patchSource(DIRTY_IDX, '"');
check('index dirty -> normalized', state === 'normalized');
check('index dirty converges to canonical', out === CLEAN_IDX);
[out, state] = patchSource(DIRTY_API, "'");
check('api dirty -> normalized', state === 'normalized');
check('api dirty converges to canonical', out === CLEAN_API);

// CRLF variants behave the same with CRLF line breaks.
const crlf = (s) => s.replace(/\n/g, '\r\n');
[out, state] = patchSource(crlf(PRISTINE_IDX), '"');
check('crlf index pristine -> patched', state === 'patched' && out === crlf(CLEAN_IDX));
[out, state] = patchSource(crlf(CLEAN_API), "'");
check('crlf api canonical -> present', state === 'present' && out === crlf(CLEAN_API));

// Entry not last (future host adds a provider after us) keeps its comma.
const MID = 'const WEB_SETTINGS_NAMESPACES = [\n\t"agent-loop",\n\t"langsearch"\t"next-provider"\n];\nrest';
[out, state] = patchSource(MID, '"');
check('mid-list dirty -> normalized', state === 'normalized');
check('mid-list keeps trailing comma', out === 'const WEB_SETTINGS_NAMESPACES = [\n\t"agent-loop",\n\t"langsearch",\n\t"next-provider"\n];\nrest');

// Layout drift fails loud instead of guessing.
[, state] = patchSource('const OTHER = [];\n', '"');
check('missing marker -> missing', state === 'missing');
[, state] = patchSource('const WEB_SETTINGS_NAMESPACES = [\n\t"a"\n', '"');
check('missing array close -> missing', state === 'missing');

if (failures) {
  console.log(`\n${failures} FAILURES`);
  process.exit(1);
}
console.log('\npatch tests OK');
