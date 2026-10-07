import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve, join } from 'node:path'
import test from 'node:test'

const startup = resolve('scripts/start.sh')
function run(searchConfigured: boolean, failReindex = false) {
  const cwd = mkdtempSync(join(tmpdir(), 'search-start-'))
  try {
    writeFileSync(join(cwd, 'stages'), '')
    const bin = join(cwd, 'node_modules/.bin')
    mkdirSync(bin, { recursive: true })
    const stub = (name: string, body: string) => writeFileSync(join(bin, name), `#!/bin/sh\n${body}\n`, { mode: 0o755 })
    stub('payload', 'echo migrate >> stages')
    stub('tsx', `echo reindex >> stages\nexit ${failReindex ? 1 : 0}`)
    stub('next', 'echo serve >> stages')
    let success = true
    try { execFileSync('/bin/sh', [startup], { cwd, env: { ...process.env, OPENSEARCH_URL: searchConfigured ? 'http://search.invalid' : '' }, stdio: 'pipe' }) }
    catch { success = false }
    return { success, stages: readFileSync(join(cwd, 'stages'), 'utf8').trim().split('\n').filter(Boolean) }
  } finally { rmSync(cwd, { recursive: true, force: true }) }
}

test('deployment rebuilds missing search documents before serving requests', () => {
  assert.deepEqual(run(true), { success: true, stages: ['migrate', 'reindex', 'serve'] })
})
test('failed configured reindex is detectable and cannot be reported as a successful startup', () => {
  assert.deepEqual(run(true, true), { success: false, stages: ['migrate', 'reindex'] })
})
test('environments intentionally without search can still start', () => {
  assert.deepEqual(run(false), { success: true, stages: ['migrate', 'serve'] })
})
