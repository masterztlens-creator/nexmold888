/**
 * NEXMOLD V7.14
 * Production Build Orchestrator
 *
 * Pipeline:
 * Release Preflight
 * -> Runtime Gate
 * -> Sitemap Gate
 * -> Astro Build
 *
 * Fail closed.
 */

import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { existsSync } from 'node:fs';

import { runRuntimeGate } from './runtime-gate.mjs';
import { runSitemapGate } from './sitemap-gate.mjs';
import { runReleasePreflight } from './release-preflight.mjs';

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = dirname(SCRIPT_DIR);

export function runPreflight(root = PROJECT_ROOT, env = process.env) {
  const runtime = runRuntimeGate(env);
  const sitemap = runSitemapGate(root);
  const release = runReleasePreflight(root);

  const passed =
    runtime.passed &&
    sitemap.passed &&
    release.passed;

  return Object.freeze({
    orchestrator: 'V7.14',
    phase: 'preflight',
    passed,
    runtime,
    sitemap,
    release
  });
}

export function runBuild(root = PROJECT_ROOT, env = process.env) {
  const preflight = runPreflight(root, env);

  if (!preflight.passed) {
    console.error('[V7.14 Build Orchestrator] PREFLIGHT FAILED');
    console.error(JSON.stringify(preflight, null, 2));

    return Object.freeze({
      ...preflight,
      phase: 'build-blocked',
      build: {
        passed: false,
        exitCode: null
      },
      passed: false
    });
  }

  console.log('[V7.14 Build Orchestrator] PREFLIGHT PASS');
  console.log('[V7.14 Build Orchestrator] STARTING ASTRO BUILD');

  const astroCli = join(
    root,
    'node_modules',
    '.bin',
    'astro.cmd'
  );

  if (!existsSync(astroCli)) {
    console.error(
      `[V7.14 Build Orchestrator] Astro CLI not found: ${astroCli}`
    );

    return Object.freeze({
      ...preflight,
      phase: 'build',
      build: {
        passed: false,
        exitCode: null
      },
      passed: false
    });
  }

  const result = spawnSync(
    process.env.ComSpec || 'cmd.exe',
    ['/d', '/c', astroCli, 'build'],
    {
      cwd: root,
      env,
      stdio: 'inherit',
      windowsHide: false
    }
  );

  const buildPassed =
    result.error == null &&
    result.status === 0;

  if (buildPassed) {
    console.log('[V7.14 Build Orchestrator] BUILD PASS');
  } else {
    console.error('[V7.14 Build Orchestrator] BUILD FAILED');

    if (result.error) {
      console.error(result.error);
    }

    console.error(
      `[V7.14 Build Orchestrator] exitCode=${result.status}`
    );
  }

  return Object.freeze({
    ...preflight,
    phase: 'build',
    build: {
      passed: buildPassed,
      exitCode: result.status
    },
    passed: buildPassed
  });
}

if (process.argv.includes('--preflight')) {
  const result = runPreflight();

  console.log(JSON.stringify(result, null, 2));

  if (!result.passed) {
    process.exitCode = 1;
  }
} else {
  const result = runBuild();

  if (!result.passed) {
    process.exitCode = 1;
  }
}
