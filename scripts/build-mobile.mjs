#!/usr/bin/env node
/**
 * Safe mobile static export script for Capacitor (`output: 'export'`).
 *
 * Next.js static export cannot bundle server-only Route Handlers (`src/app/api/**`,
 * `src/app/auth/callback`) or proxy middleware (`src/proxy.ts`). This script temporarily
 * stashes them outside `src/` during `next build` and GUARANTEES restoration in a
 * `finally` block (plus SIGINT/SIGTERM cleanup handlers) before running `npx cap sync`.
 */

import { execSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const STASH_DIR = path.join(ROOT, '.mobile-export-stash')
const NEXT_TYPES_DIR = path.join(ROOT, '.next', 'types')
const NEXT_DEV_TYPES_DIR = path.join(ROOT, '.next', 'dev', 'types')

const STASH_TARGETS = [
  {
    label: 'src/app/api',
    src: path.join(ROOT, 'src', 'app', 'api'),
    stash: path.join(STASH_DIR, 'api'),
    stashed: false,
  },
  {
    label: 'src/app/auth/callback',
    src: path.join(ROOT, 'src', 'app', 'auth', 'callback'),
    stash: path.join(STASH_DIR, 'auth-callback'),
    stashed: false,
  },
  {
    label: 'src/proxy.ts',
    src: path.join(ROOT, 'src', 'proxy.ts'),
    stash: path.join(STASH_DIR, 'proxy.ts'),
    stashed: false,
  },
]

const skipCapSync = process.argv.includes('--skip-cap-sync')

function restoreTarget(target) {
  if (existsSync(target.stash) && !existsSync(target.src)) {
    mkdirSync(path.dirname(target.src), { recursive: true })
    renameSync(target.stash, target.src)
    target.stashed = false
    return true
  }
  return false
}

function restoreStashed() {
  for (const target of [...STASH_TARGETS].reverse()) {
    if (target.stashed) {
      restoreTarget(target)
    }
  }
  if (existsSync(STASH_DIR) && readdirSync(STASH_DIR).length === 0) {
    rmSync(STASH_DIR, { recursive: true, force: true })
  }
}

function handleSignal(signal) {
  console.error(`\n[build:mobile] Received ${signal}, restoring stashed server routes...`)
  restoreStashed()
  process.exit(1)
}

process.on('SIGINT', () => handleSignal('SIGINT'))
process.on('SIGTERM', () => handleSignal('SIGTERM'))

// Recover cleanly if a previous interrupted run left a stash behind
for (const target of STASH_TARGETS) {
  restoreTarget(target)
}

let buildSucceeded = false

try {
  mkdirSync(STASH_DIR, { recursive: true })

  for (const target of STASH_TARGETS) {
    if (existsSync(target.src)) {
      renameSync(target.src, target.stash)
      target.stashed = true
    }
  }

  // Clear stale Next.js generated type validators (prod & dev) that may reference stashed routes
  for (const staleDir of [NEXT_TYPES_DIR, NEXT_DEV_TYPES_DIR]) {
    if (existsSync(staleDir)) {
      rmSync(staleDir, { recursive: true, force: true })
    }
  }

  console.log('[build:mobile] Running Next.js static export (NEXT_PUBLIC_BUILD_TARGET=mobile)...')
  execSync('npx next build', {
    cwd: ROOT,
    stdio: 'inherit',
    env: {
      ...process.env,
      NEXT_PUBLIC_BUILD_TARGET: 'mobile',
    },
  })
  buildSucceeded = true
} finally {
  restoreStashed()
  console.log('[build:mobile] Restored src/app/api, src/app/auth/callback, and src/proxy.ts intact.')
}

if (buildSucceeded && !skipCapSync) {
  console.log('[build:mobile] Syncing static out/ into Capacitor native shells (npx cap sync)...')
  execSync('npx cap sync', {
    cwd: ROOT,
    stdio: 'inherit',
  })
}
