#!/usr/bin/env node
/**
 * fix-build-sources.mjs — Ensure files that esbuild must resolve exist under src/
 *
 * Run after prepare-src (or standalone). Idempotent.
 */
import { mkdir, writeFile } from 'node:fs/promises'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = join(__dirname, '..')
const SRC = join(ROOT, 'src')
const STUBS_SRC = join(SRC, 'stubs', 'bun-bundle.js')
const STUBS_ROOT = join(ROOT, 'stubs', 'bun-bundle.js')
const PROTECTED = join(SRC, 'utils', 'protectedNamespace.js')

const BUN_BUNDLE = `/**
 * Stub for Bun's \`bun:bundle\` \`feature()\` — esbuild / Node builds always see
 * compile-time flags as disabled.
 */
export function feature(_name) {
  return false
}
`

const PROTECTED_NS = `/**
 * Stub for internal Anthropic namespace allowlist (not shipped in public source).
 * \`envUtils.isInProtectedNamespace\` only runs this when USER_TYPE === 'ant'.
 */
export function checkProtectedNamespace() {
  return false
}
`

async function main() {
  await mkdir(dirname(STUBS_SRC), { recursive: true })
  await writeFile(STUBS_SRC, BUN_BUNDLE, 'utf8')
  console.log(`✅ ${STUBS_SRC.replace(ROOT + '/', '')}`)

  await mkdir(dirname(PROTECTED), { recursive: true })
  await writeFile(PROTECTED, PROTECTED_NS, 'utf8')
  console.log(`✅ ${PROTECTED.replace(ROOT + '/', '')}`)

  await mkdir(dirname(STUBS_ROOT), { recursive: true })
  await writeFile(STUBS_ROOT, BUN_BUNDLE, 'utf8')
  console.log(`✅ ${STUBS_ROOT.replace(ROOT + '/', '')} (mirror)`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
