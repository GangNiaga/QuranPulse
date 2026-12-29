#!/usr/bin/env node
/**
 * Safe mobile static export script for Capacitor (`output: 'export'`).
 *
 * Next.js static export cannot bundle server-only Route Handlers (`src/app/api/**`)
 * or proxy middleware (`src/proxy.ts`). This script temporarily stashes them outside
 * `src/` during `next build` and GUARANTEES restoration in a `finally` block (plus
 * SIGINT/SIGTERM cleanup handlers) before running `npx cap sync`.
 */

import { execSync } from 'node:child_process'
import { existsSync, mkdirSync, renameSync, rmSync } from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const STASH_DIR = path.join(ROOT, '.mobile-export-stash')
const API_SRC = path.join(ROOT, 'src', 'app', 'api')
const API_STASH = path.join(STASH_DIR, 'api')
const PROXY_SRC = path.join(ROOT, 'src', 'proxy.ts')
const PROXY_STASH = path.join(STASH_DIR, 'proxy.ts')
const NEXT_TYPES_DIR = path.join(ROOT, '.next', 'types')
const NEXT_DEV_TYPES_DIR = path.join(ROOT, '.next', 'dev', 'types')

const skipCapSync = process.argv.includes('--skip-cap-sync')

let stashedApi = false
let stashedProxy = false

function restoreStashed() {
  if (stashedApi && existsSync(API_STASH) && !existsSync(API_SRC)) {
    renameSync(API_STASH, API_SRC)
    stashedApi = false
  }
  if (stashedProxy && existsSync(PROXY_STASH) && !existsSync(PROXY_SRC)) {
    renameSync(PROXY_STASH, PROXY_SRC)
    stashedProxy = false
  }
  if (existsSync(STASH_DIR)) {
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
if (existsSync(API_STASH) && !existsSync(API_SRC)) {
  renameSync(API_STASH, API_SRC)
}
if (existsSync(PROXY_STASH) && !existsSync(PROXY_SRC)) {
  renameSync(PROXY_STASH, PROXY_SRC)
}

let buildSucceeded = false

try {
  mkdirSync(STASH_DIR, { recursive: true })

  if (existsSync(API_SRC)) {
    renameSync(API_SRC, API_STASH)
    stashedApi = true
  }
  if (existsSync(PROXY_SRC)) {
    renameSync(PROXY_SRC, PROXY_STASH)
    stashedProxy = true
  }

  // Clear stale Next.js generated type validators (prod & dev) that may reference stashed /api routes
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
  console.log('[build:mobile] Restored src/app/api and src/proxy.ts intact.')
}

if (buildSucceeded && !skipCapSync) {
  console.log('[build:mobile] Syncing static out/ into Capacitor native shells (npx cap sync)...')
  execSync('npx cap sync', {
    cwd: ROOT,
    stdio: 'inherit',
  })
}
