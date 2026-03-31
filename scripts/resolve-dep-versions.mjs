#!/usr/bin/env node
import { readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)
const __dirname = dirname(fileURLToPath(import.meta.url))

async function versionFor(p) {
  try {
    const { stdout } = await execFileAsync('npm', ['view', p, 'version'], {
      timeout: 25000,
    })
    return [p, stdout.trim()]
  } catch {
    return [p, null]
  }
}

async function pool(items, limit, fn) {
  const out = []
  let i = 0
  async function worker() {
    while (i < items.length) {
      const idx = i++
      out[idx] = await fn(items[idx])
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker))
  return out
}

const input = process.argv.slice(2).length
  ? process.argv.slice(2)
  : (await readFile(join(__dirname, 'scanned-packages.txt'), 'utf8'))
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)

const results = await pool(input, 12, versionFor)

const deps = {}
const missing = []
for (const [p, v] of results) {
  if (v) deps[p] = `^${v}`
  else missing.push(p)
}

const out = { dependencies: deps, _unresolved: missing }
console.log(JSON.stringify(out, null, 2))
