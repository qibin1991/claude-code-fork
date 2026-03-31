#!/usr/bin/env node
/**
 * build.mjs — Best-effort build of Claude Code v2.1.88 from source
 *
 * ⚠️  IMPORTANT: A complete rebuild requires the Bun runtime's compile-time
 *     intrinsics (feature(), MACRO, bun:bundle). This script provides a
 *     best-effort build using esbuild. See KNOWN_ISSUES.md for details.
 *
 * What this script does:
 *   1. Copy src/ → build-src/ (original untouched)
 *   2. Replace `feature('X')` → `false`  (compile-time → runtime)
 *   3. Replace `MACRO.VERSION` etc → string literals
 *   4. Replace `import from 'bun:bundle'` → stub
 *   5. Create stubs for missing feature-gated modules
 *   6. Bundle with esbuild → dist/cli.js
 *
 * Requirements: Node.js >= 18, npm
 * Usage:       node scripts/build.mjs
 */

import { readdir, readFile, writeFile, mkdir, cp, rm, stat } from 'node:fs/promises'
import { join, dirname, resolve, relative, isAbsolute } from 'node:path'
import { execSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = join(__dirname, '..')
const VERSION = '2.1.88'
const BUILD = join(ROOT, 'build-src')
const ENTRY = join(BUILD, 'entry.ts')

// ── Helpers ────────────────────────────────────────────────────────────────

async function* walk(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name)
    if (e.isDirectory() && e.name !== 'node_modules') yield* walk(p)
    else yield p
  }
}

async function exists(p) { try { await stat(p); return true } catch { return false } }

async function ensureEsbuild() {
  try { execSync('npx esbuild --version', { stdio: 'pipe' }) }
  catch {
    console.log('📦 Installing esbuild...')
    execSync('npm install --save-dev esbuild', { cwd: ROOT, stdio: 'inherit' })
  }
}

// ══════════════════════════════════════════════════════════════════════════════
// PHASE 1: Copy source
// ══════════════════════════════════════════════════════════════════════════════

await rm(BUILD, { recursive: true, force: true })
await mkdir(BUILD, { recursive: true })
await cp(join(ROOT, 'src'), join(BUILD, 'src'), { recursive: true })
console.log('✅ Phase 1: Copied src/ → build-src/')

// ══════════════════════════════════════════════════════════════════════════════
// PHASE 2: Transform source
// ══════════════════════════════════════════════════════════════════════════════

let transformCount = 0

// MACRO replacements
const MACROS = {
  'MACRO.VERSION': `'${VERSION}'`,
  'MACRO.BUILD_TIME': `''`,
  'MACRO.FEEDBACK_CHANNEL': `'https://github.com/anthropics/claude-code/issues'`,
  'MACRO.ISSUES_EXPLAINER': `'https://github.com/anthropics/claude-code/issues/new/choose'`,
  'MACRO.FEEDBACK_CHANNEL_URL': `'https://github.com/anthropics/claude-code/issues'`,
  'MACRO.ISSUES_EXPLAINER_URL': `'https://github.com/anthropics/claude-code/issues/new/choose'`,
  'MACRO.NATIVE_PACKAGE_URL': `'@anthropic-ai/claude-code'`,
  'MACRO.PACKAGE_URL': `'@anthropic-ai/claude-code'`,
  'MACRO.VERSION_CHANGELOG': `''`,
}

for await (const file of walk(join(BUILD, 'src'))) {
  if (!file.match(/\.[tj]sx?$/)) continue

  let src = await readFile(file, 'utf8')
  let changed = false

  // 2a. feature('X') → false
  if (/\bfeature\s*\(\s*['"][A-Z_]+['"]\s*\)/.test(src)) {
    src = src.replace(/\bfeature\s*\(\s*['"][A-Z_]+['"]\s*\)/g, 'false')
    changed = true
  }

  // 2b. MACRO.X → literals
  for (const [k, v] of Object.entries(MACROS)) {
    if (src.includes(k)) {
      src = src.replaceAll(k, v)
      changed = true
    }
  }

  // 2c. Remove bun:bundle import (feature() is already replaced)
  if (src.includes("from 'bun:bundle'") || src.includes('from "bun:bundle"')) {
    src = src.replace(/import\s*\{\s*feature\s*\}\s*from\s*['"]bun:bundle['"];?\n?/g, '// feature() replaced with false at build time\n')
    changed = true
  }

  // 2d. Remove type-only import of global.d.ts
  if (src.includes("import '../global.d.ts'") || src.includes("import './global.d.ts'")) {
    src = src.replace(/import\s*['"][.\/]*global\.d\.ts['"];?\n?/g, '')
    changed = true
  }

  if (changed) {
    await writeFile(file, src, 'utf8')
    transformCount++
  }
}
console.log(`✅ Phase 2: Transformed ${transformCount} files`)

// ══════════════════════════════════════════════════════════════════════════════
// PHASE 3: Create entry wrapper
// ══════════════════════════════════════════════════════════════════════════════

await writeFile(ENTRY, `// Claude Code v${VERSION} — built from source
// Copyright (c) Anthropic PBC. All rights reserved.
import './src/entrypoints/cli.tsx'
`, 'utf8')
// Isolate resolution to build-src — root tsconfig.json paths would otherwise
// resolve "src/*" to the repo's src/ instead of build-src/src/.
await writeFile(
  join(BUILD, 'tsconfig.json'),
  JSON.stringify(
    {
      compilerOptions: {
        module: 'ESNext',
        moduleResolution: 'bundler',
        jsx: 'react-jsx',
        strict: false,
        skipLibCheck: true,
        target: 'ES2022',
        baseUrl: '.',
        paths: {
          'src/*': ['src/*'],
          '@ant/claude-for-chrome-mcp': ['src/vendor-stubs/ant/claudeForChromeMcp.ts'],
          '@ant/computer-use-mcp': ['src/vendor-stubs/ant/computerUseMcp.ts'],
          '@ant/computer-use-mcp/types': ['src/vendor-stubs/ant/computerUseMcpTypes.ts'],
          '@ant/computer-use-mcp/sentinelApps': [
            'src/vendor-stubs/ant/computerUseMcpSentinelApps.ts',
          ],
          '@ant/computer-use-swift': ['src/vendor-stubs/ant/computerUseSwiftTypes.ts'],
          '@ant/computer-use-input': ['src/vendor-stubs/ant/computerUseInput.ts'],
        },
      },
      include: ['entry.ts', 'src/**/*'],
    },
    null,
    2,
  ),
  'utf8',
)
console.log('✅ Phase 3: Created entry wrapper + build-src/tsconfig.json')

// ══════════════════════════════════════════════════════════════════════════════
// PHASE 4: Iterative stub + bundle
// ══════════════════════════════════════════════════════════════════════════════

await ensureEsbuild()

/** @param {string} importerPath from esbuild (e.g. src/foo.ts or build-src/src/foo.ts) */
function normalizeImporterToAbsolute(importerPath) {
  const t = importerPath.replace(/\\/g, '/').trim()
  if (t.startsWith('build-src/')) return join(ROOT, ...t.split('/'))
  if (t.startsWith('src/')) return join(BUILD, ...t.split('/'))
  return join(ROOT, ...t.split('/'))
}

/**
 * Parse esbuild stderr: pairs of (import specifier, importer file path).
 */
function parseResolveErrors(output) {
  const results = []
  const lines = output.split('\n')
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/Could not resolve "([^"]+)"/)
    if (!m) continue
    const spec = m[1]
    let importer = null
    for (let j = i + 1; j < Math.min(i + 30, lines.length); j++) {
      const line = lines[j]
      if (!line.trim()) continue
      const pm = line.match(/^\s+([^\s]+):\d+:\d+:/)
      if (pm) {
        importer = pm[1]
        break
      }
    }
    results.push({ spec, importer })
  }
  return results
}

function isInsideBuild(absPath) {
  const a = resolve(absPath)
  const b = resolve(BUILD)
  const rel = relative(b, a)
  return rel !== '' && !rel.startsWith('..') && !isAbsolute(rel)
}

async function writeAutoStub(targetPath) {
  if (await exists(targetPath)) return false
  await mkdir(dirname(targetPath), { recursive: true })
  const lower = targetPath.toLowerCase()
  if (/\.(txt|md)$/.test(lower)) {
    await writeFile(targetPath, '', 'utf8')
  } else if (/\.json$/.test(lower)) {
    await writeFile(targetPath, '{}', 'utf8')
  } else {
    await writeFile(targetPath, '// Auto-generated stub\nexport {}\n', 'utf8')
  }
  return true
}

/** Normalize path from esbuild "No matching export in \"...\" message */
function normalizeErrorFilePath(p) {
  const t = p.replace(/\\/g, '/')
  const i = t.indexOf('build-src/')
  if (i >= 0) return join(ROOT, t.slice(i))
  return isAbsolute(t) ? t : join(ROOT, t)
}

/** Append named class exports so `import { Foo } from stub.js` resolves */
async function patchMissingNamedExports(output) {
  const re = /No matching export in "([^"]+)" for import "([^"]+)"/g
  let m
  let patched = 0
  while ((m = re.exec(output)) !== null) {
    const filePath = normalizeErrorFilePath(m[1])
    const exportName = m[2]
    if (!exportName || exportName === 'default') continue
    if (!await exists(filePath)) continue
    let content = await readFile(filePath, 'utf8')
    if (new RegExp(`export\\s+(async\\s+)?(function|class|const)\\s+${exportName}\\b`).test(content)) {
      continue
    }
    if (new RegExp(`export\\s*\\{[^}]*\\b${exportName}\\b`).test(content)) continue
    const line = `export const ${exportName} = class ${exportName} {}\n`
    await writeFile(filePath, content.trimEnd() + '\n' + line, 'utf8')
    patched++
  }
  return patched
}

const OUT_DIR = join(ROOT, 'dist')
await mkdir(OUT_DIR, { recursive: true })
const OUT_FILE = join(OUT_DIR, 'cli.js')

// Run up to 5 rounds of: esbuild → collect missing → create stubs → retry
const MAX_ROUNDS = 12
let succeeded = false

for (let round = 1; round <= MAX_ROUNDS; round++) {
  console.log(`\n🔨 Phase 4 round ${round}/${MAX_ROUNDS}: Bundling...`)

  let esbuildOutput = ''
  try {
    esbuildOutput = execSync([
      'npx esbuild',
      `"${ENTRY}"`,
      '--bundle',
      '--platform=node',
      '--target=node18',
      '--format=esm',
      `--outfile="${OUT_FILE}"`,
      `--tsconfig="${join(BUILD, 'tsconfig.json')}"`,
      '--loader:.md=text',
      '--loader:.txt=text',
      `--banner:js=$'#!/usr/bin/env node\\n// Claude Code v${VERSION} (built from source)\\n// Copyright (c) Anthropic PBC. All rights reserved.\\n'`,
      // Without this, --packages=external leaves `import 'src/…'` in the bundle
      // (Node treats `src` as an npm package). Map the tsconfig path alias to disk.
      `--alias:src=${join(BUILD, 'src')}`,
      // jsonc-parser: keep external. ESM entry uses extensionless imports (breaks in Node);
      // bundling UMD hits esbuild's "Dynamic require" in ESM output. Runtime load via
      // createRequire in src/utils/json.ts uses package "main" (UMD) and works.
      '--packages=external',
      '--external:bun:*',
      '--allow-overwrite',
      '--log-level=error',
      '--log-limit=0',
      '--sourcemap',
    ].join(' '), {
      cwd: ROOT,
      stdio: ['pipe', 'pipe', 'pipe'],
      shell: true,
    })
    succeeded = true
    break
  } catch (e) {
    esbuildOutput =
      (e.stderr && (typeof e.stderr === 'string' ? e.stderr : e.stderr.toString())) +
      (e.stdout && (typeof e.stdout === 'string' ? e.stdout : e.stdout.toString()))
  }

  const exportPatchCount = await patchMissingNamedExports(esbuildOutput)
  if (exportPatchCount > 0) {
    console.log(`   Patched ${exportPatchCount} stub named export(s)`)
  }

  const resolvePairs = parseResolveErrors(esbuildOutput)
  const missingRe = /Could not resolve "([^"]+)"/g
  const missing = new Set()
  let m
  while ((m = missingRe.exec(esbuildOutput)) !== null) {
    const mod = m[1]
    if (!mod.startsWith('node:') && !mod.startsWith('bun:') && !mod.startsWith('/')) {
      missing.add(mod)
    }
  }

  if (missing.size === 0) {
    if (exportPatchCount > 0) {
      console.log('   Retrying bundle after named-export patches...')
      continue
    }
    const errLines = esbuildOutput.split('\n').filter(l => l.includes('ERROR')).slice(0, 8)
    console.log('❌ Unrecoverable errors:')
    errLines.forEach(l => console.log('   ' + l))
    break
  }

  console.log(`   Found ${missing.size} unresolved specifiers, creating stubs...`)

  let stubCount = 0
  const seen = new Set()

  for (const { spec, importer } of resolvePairs) {
    if (!spec || spec.startsWith('node:') || spec.startsWith('bun:')) continue
    let targetAbs = null
    if (isAbsolute(spec) && !spec.startsWith('//')) {
      targetAbs = spec
    } else if (spec.startsWith('.') && importer) {
      const impAbs = normalizeImporterToAbsolute(importer)
      targetAbs = resolve(dirname(impAbs), spec)
    } else if (spec.startsWith('/') && importer) {
      const impAbs = normalizeImporterToAbsolute(importer)
      targetAbs = resolve(dirname(impAbs), spec)
    } else if (!spec.startsWith('.') && (spec.includes('/') || /\.[a-z]+$/i.test(spec))) {
      targetAbs = join(BUILD, 'src', spec)
    } else {
      continue
    }
    if (!isInsideBuild(targetAbs)) continue
    const key = resolve(targetAbs)
    if (seen.has(key)) continue
    seen.add(key)
    if (await writeAutoStub(targetAbs)) stubCount++
  }

  console.log(`   Created ${stubCount} stubs`)
}

if (succeeded) {
  const size = (await stat(OUT_FILE)).size
  console.log(`\n✅ Build succeeded: ${OUT_FILE}`)
  console.log(`   Size: ${(size / 1024 / 1024).toFixed(1)}MB`)
  console.log(`\n   Usage:  node ${OUT_FILE} --version`)
  console.log(`           node ${OUT_FILE} -p "Hello"`)
} else {
  console.error('\n❌ Build failed after all rounds.')
  console.error('   The transformed source is in build-src/ for inspection.')
  console.error('\n   To fix manually:')
  console.error('   1. Check build-src/ for the transformed files')
  console.error('   2. Create missing stubs in build-src/src/')
  console.error('   3. Re-run: node scripts/build.mjs')
  process.exit(1)
}
