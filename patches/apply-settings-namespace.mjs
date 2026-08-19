#!/usr/bin/env node
/** Apply the `langsearch-settings-namespace` host patch to an installed
 *  @deepseek-ai/dsh package tree.
 *
 * Why this exists
 *   The Web settings page only serves settings namespaces that are hard-coded
 *   in the gateway package's WEB_SETTINGS_NAMESPACES allowlist
 *   (dsh-host-apiproxy lib/index.js and lib/types/api-proxy.js). An
 *   out-of-tree plugin cannot extend that allowlist by declaration — the host
 *   comment in both files marks moving it to `settings.register()` self-
 *   exposure as "deferred work" — so without this patch the plugin's
 *   `langsearch` settings card answers `settings-not-exposed` and never
 *   renders. `cordis.patch.yml` can express bundle rows, not host source, so
 *   the change is carried as a host patch (this directory).
 *
 * What it does
 *   Converges the allowlist in both files to exactly one canonical form:
 *   the `langsearch` entry on its own line as the last element. The function
 *   is total: pristine trees get the entry inserted, trees patched by older
 *   script versions (entry jammed onto the previous line plus a stray
 *   newline) are normalized, and already-canonical trees are left untouched.
 *   First modification of a file keeps a `.bak-langsearch` backup so the
 *   original can be restored (`Move-Item file.bak-langsearch file` or `git
 *   checkout` on a checkout host).
 *
 * Pinned baseline
 *   @deepseek-ai/dsh 0.1.0-rc.6 (installed package layout:
 *   node_modules/@deepseek-ai/dsh-host-apiproxy/lib/...). The seam is a
 *   single-line insertion, so later hosts usually keep patching; if the
 *   marker moves or the allowlist disappears, the script fails loud instead
 *   of guessing. Re-run after every global dsh upgrade.
 *
 * Usage
 *   node patches/apply-settings-namespace.mjs            # apply (idempotent)
 *   node patches/apply-settings-namespace.mjs --check    # verify only, exit 2 if not canonical
 *
 * Environment
 *   DSH_INSTALL_DIR  absolute path to the @deepseek-ai/dsh package directory
 *                    (default: the standard global npm/pnpm locations).
 */
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const MARKER = 'WEB_SETTINGS_NAMESPACES = [';
const ENTRY_RE = /['"]langsearch['"]/;
const NAMESPACE_AFTER = /['"][A-Za-z0-9][A-Za-z0-9-]*['"]/;

/**
 * Converge one host file's WEB_SETTINGS_NAMESPACES array onto the canonical
 * form where `langsearch` is the last element on its own line.
 *
 * @param {string} text  full file text
 * @param {string} quote quote style of the entry in this file ('"' or "'")
 * @returns {[string, 'missing'|'present'|'patched'|'normalized']}
 *   the (possibly new) text and the state of the input:
 *   - `missing`:    marker or array close not found — layout changed, fail loud
 *   - `present`:    already canonical — returned unchanged
 *   - `patched`:    entry was absent, now inserted
 *   - `normalized`: entry existed in a non-canonical shape, now canonical
 */
export function patchSource(text, quote) {
  const start = text.indexOf(MARKER);
  if (start === -1) return [text, 'missing'];
  const close = text.indexOf('];', start);
  if (close === -1) return [text, 'missing'];
  let body = text.slice(start, close);
  const eol = body.includes('\r\n') ? '\r\n' : '\n';

  const match = ENTRY_RE.exec(body);
  if (match) {
    // Entry exists: canonical iff its whole line is exactly the entry.
    const lineStart = body.lastIndexOf('\n', match.index) + 1;
    const lineEnd = body.indexOf('\n', match.index);
    const line = body.slice(lineStart, lineEnd === -1 ? body.length : lineEnd);
    const canonical = `${quote}langsearch${quote}`;
    if (line.trim() === canonical) return [text, 'present'];

    // Non-canonical (older script jammed the entry onto the previous
    // element's line, often with a stray newline before the close).
    const entryAt = match.index - lineStart;
    const prefix = line.slice(0, entryAt).replace(/[\t ]+$/, '');
    const suffix = line.slice(entryAt + match[0].length);
    const indent = (/^[\t ]*/.exec(prefix) || [''])[0] || (/^[\t ]*/.exec(line) || [''])[0] || '    ';
    const lastElement = !NAMESPACE_AFTER.test(suffix);
    const entryLine = prefix ? `${prefix}${/,$/.test(prefix) ? '' : ','}` : '';
    const suffixTrimmed = suffix.replace(/^[\t ]+/, '').replace(/^,/, '').replace(/[\t ]+$/, '');
    let replacement = (entryLine ? `${entryLine}${eol}` : '') + indent + canonical + (lastElement ? '' : ',');
    if (!lastElement && suffixTrimmed) replacement += eol + indent + suffixTrimmed;
    body = body.slice(0, lineStart) + replacement + body.slice(lineEnd === -1 ? body.length : lineEnd);
    // Collapse whatever whitespace trailed the entry down to one line break.
    body = body.replace(/[\r\n \t]+$/, '') + eol;
    return [text.slice(0, start) + body + text.slice(close), 'normalized'];
  }

  // Entry absent: insert it after the current last element.
  const trimmed = body.replace(/[\r\n \t]+$/, '');
  const lastChar = trimmed[trimmed.length - 1] ?? '';
  const comma = lastChar === '"' || lastChar === "'" ? ',' : '';
  const lastLine = trimmed.slice(trimmed.lastIndexOf('\n') + 1);
  const indent = (/^[\t ]*/.exec(lastLine) || [''])[0] || '    ';
  const inserted = `${trimmed}${comma}${eol}${indent}${quote}langsearch${quote}${eol}`;
  return [text.slice(0, start) + inserted + text.slice(close), 'patched'];
}

/** Candidate roots of the global dsh install (the package dir, not a parent). */
function candidateRoots() {
  const roots = [];
  if (process.env.DSH_INSTALL_DIR) roots.push(process.env.DSH_INSTALL_DIR);
  const home = homedir();
  if (process.platform === 'win32' && process.env.APPDATA) {
    roots.push(join(process.env.APPDATA, 'npm', 'node_modules', '@deepseek-ai', 'dsh'));
  }
  if (process.platform === 'darwin') {
    roots.push('/usr/local/lib/node_modules/@deepseek-ai/dsh', '/opt/homebrew/lib/node_modules/@deepseek-ai/dsh');
  } else {
    roots.push('/usr/local/lib/node_modules/@deepseek-ai/dsh', '/usr/lib/node_modules/@deepseek-ai/dsh');
  }
  if (process.platform === 'win32' && home) {
    roots.push(join(home, 'AppData', 'Roaming', 'npm', 'node_modules', '@deepseek-ai', 'dsh'));
  }
  return roots;
}

function findGatewayDir() {
  for (const root of candidateRoots()) {
    if (!root) continue;
    const dir = join(root, 'node_modules', '@deepseek-ai', 'dsh-host-apiproxy');
    if (existsSync(join(dir, 'lib', 'index.js'))) return dir;
    const direct = join(root, '@deepseek-ai', 'dsh-host-apiproxy');
    if (existsSync(join(direct, 'lib', 'index.js'))) return direct;
  }
  return undefined;
}

/** [relative path under the gateway dir, quote style used by that file] */
const TARGETS = [
  ['lib/index.js', '"'],
  ['lib/types/api-proxy.js', "'"],
];

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const checkOnly = process.argv.includes('--check');
  const gatewayDir = findGatewayDir();
  if (!gatewayDir) {
    console.error('apply-settings-namespace: could not locate the installed @deepseek-ai/dsh-host-apiproxy.');
    console.error('Set DSH_INSTALL_DIR to the @deepseek-ai/dsh package directory and re-run.');
    process.exit(1);
  }
  let allPresent = true;
  for (const [rel, quote] of TARGETS) {
    const file = join(gatewayDir, rel);
    if (!existsSync(file)) {
      console.log(`apply-settings-namespace: skip (absent) ${file}`);
      continue;
    }
    const original = readFileSync(file, 'utf8');
    const [next, state] = patchSource(original, quote);
    if (state === 'missing') {
      console.log(`apply-settings-namespace: FAIL no WEB_SETTINGS_NAMESPACES in ${file} (host layout changed? check the patch README)`);
      allPresent = false;
      continue;
    }
    if (state === 'present') {
      console.log(`apply-settings-namespace: already canonical ${file}`);
      continue;
    }
    if (checkOnly) {
      console.log(`apply-settings-namespace: NEEDS PATCH (${state}) ${file}`);
      allPresent = false;
      continue;
    }
    const backup = `${file}.bak-langsearch`;
    if (!existsSync(backup)) copyFileSync(file, backup);
    writeFileSync(file, next, 'utf8');
    console.log(`apply-settings-namespace: ${state} ${file}${existsSync(backup) ? ` (backup: ${backup})` : ''}`);
  }
  if (checkOnly) {
    console.log(allPresent ? 'apply-settings-namespace: --check OK (langsearch allowlisted canonically in every target)' : 'apply-settings-namespace: --check FAILED');
    process.exit(allPresent ? 0 : 2);
  }
  console.log('apply-settings-namespace: done. Restart `dsh web` for the allowlist to take effect.');
}
