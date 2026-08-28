/**
 * NEXMOLD V7.14
 * Release Preflight
 *
 * Non-destructive production readiness checks.
 */

import fs from 'node:fs';
import path from 'node:path';

export function runReleasePreflight(root = process.cwd()) {
  const requiredFiles = [
    'package.json',
    'astro.config.mjs',
    'src',
    'public'
  ];

  const checks = requiredFiles.map(relativePath => {
    const target = path.join(root, relativePath);

    return {
      id: 'exists:' + relativePath,
      passed: fs.existsSync(target)
    };
  });

  const failed = checks.filter(check => !check.passed);

  const result = {
    gate: 'release-preflight',
    passed: failed.length === 0,
    checks
  };

  if (!result.passed) {
    throw new Error(
      '[V7.14 Release Preflight] FAILED: ' +
      failed.map(check => check.id).join(', ')
    );
  }

  return Object.freeze(result);
}
