#!/usr/bin/env node
/**
 * Create node_modules symlinks so the peer packages langsearch-dsh imports
 * resolve from the plugin's own directory.
 *
 * The profile installs this plugin as a `file:` link; Node resolves the
 * plugin's bare imports from its REAL path, which sits outside the
 * DSH-managed node_modules trees (profile node_modules and the
 * $DSH_HOME/profiles/node_modules fallback). This script symlinks the
 * required packages from the active dsh installation next to the plugin.
 *
 * Re-run after a dsh upgrade or if the profile's `pnpm install` prunes the
 * plugin's node_modules. With --check it only verifies links and then
 * imports the plugin entry in-process to prove resolution works.
 *
 * Usage: node scripts/link-deps.mjs [--check] [--from <dsh node_modules dir>]
 */
import { existsSync, lstatSync, mkdirSync, readFileSync, readlinkSync, rmSync, symlinkSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Script } from 'node:vm';

/** Peer packages this plugin imports directly. */
const PACKAGES = [
  '@deepseek-ai/dsh-credentials',
  '@deepseek-ai/dsh-settings',
  '@deepseek-ai/dsh-tools',
  '@deepseek-ai/dsh-web',
  '@deepseek-ai/schemastery',
];

const here = dirname(fileURLToPath(import.meta.url));
const pluginDir = resolve(here, '..');

const args = process.argv.slice(2);
const checkOnly = args.includes('--check');
const fromIndex = args.indexOf('--from');

function dshInstallCandidates() {
  const list = [];
  if (process.env.DSH_INSTALL_DIR) list.push(process.env.DSH_INSTALL_DIR);
  if (process.platform === 'win32' && process.env.APPDATA) {
    list.push(join(process.env.APPDATA, 'npm', 'node_modules', '@deepseek-ai', 'dsh', 'node_modules'));
  }
  for (const base of ['/usr/local/lib/node_modules', '/usr/lib/node_modules']) {
    list.push(join(base, '@deepseek-ai', 'dsh', 'node_modules'));
  }
  return list;
}

function findInstallNodeModules() {
  if (fromIndex !== -1) {
    if (args[fromIndex + 1] === undefined) {
      console.error('link-deps: --from requires a directory argument');
      process.exit(1);
    }
    return resolve(args[fromIndex + 1]);
  }
  for (const candidate of dshInstallCandidates()) {
    if (existsSync(join(candidate, '@deepseek-ai', 'dsh-web', 'package.json'))) return candidate;
  }
  console.error('link-deps: could not locate the dsh installation node_modules; pass --from <dir> or set DSH_INSTALL_DIR');
  process.exit(1);
}

const fromDir = findInstallNodeModules();
let failed = false;

for (const pkg of PACKAGES) {
  const parts = pkg.split('/');
  const source = join(fromDir, ...parts);
  if (!existsSync(join(source, 'package.json'))) {
    console.error(`link-deps: ${pkg} not found in ${fromDir}`);
    failed = true;
    continue;
  }
  const link = join(pluginDir, 'node_modules', ...parts);
  mkdirSync(dirname(link), { recursive: true });
  let existing;
  try {
    existing = lstatSync(link);
  } catch {
    existing = undefined;
  }
  if (existing?.isSymbolicLink()) {
    if (readlinkSync(link) === source) {
      console.log(`ok      ${pkg}`);
      continue;
    }
    rmSync(link, { recursive: true, force: true });
  } else if (existing !== undefined) {
    console.error(`link-deps: ${link} exists and is not a symlink; refusing to replace it`);
    failed = true;
    continue;
  }
  if (checkOnly) {
    console.log(`missing ${pkg}`);
    failed = true;
    continue;
  }
  symlinkSync(source, link, process.platform === 'win32' ? 'junction' : 'dir');
  console.log(`linked  ${pkg} -> ${source}`);
}

if (checkOnly && !failed) {
  try {
    const mod = await import(pathToFileURL(join(pluginDir, 'lib', 'index.js')).href);
    if (mod.name !== 'web-search-langsearch' || typeof mod.apply !== 'function') {
      throw new Error('unexpected plugin exports (expected name=web-search-langsearch and an apply function)');
    }
    console.log(`check   plugin entry imports cleanly (${mod.name})`);
  } catch (error) {
    console.error(`link-deps: plugin entry import failed: ${error instanceof Error ? error.message : String(error)}`);
    failed = true;
  }
  // The browser half is a classic script (no ESM); compile-check it without executing.
  try {
    new Script(readFileSync(join(pluginDir, 'browser', 'client.js'), 'utf8'));
    console.log('check   browser bundle parses as a classic script');
  } catch (error) {
    console.error(`link-deps: browser bundle failed to parse: ${error instanceof Error ? error.message : String(error)}`);
    failed = true;
  }
}

process.exit(failed ? 1 : 0);
