// After an isolated node-server build: node scripts/verify-packed-cold-load.mjs OUTPUT_DIR.
// A missing route exercises actual SSR without touching database loaders.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { resolve } from 'node:path'
import { once } from 'node:events'
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'

const output = resolve(process.argv[2])
// Importing the packaged driver is inert: no client or database connection is created.
const require = createRequire(resolve(output, 'server/index.mjs'))
const { default: postgres } = await import(pathToFileURL(require.resolve('postgres')).href)
assert.equal(typeof postgres, 'function')
let logs = ''
const child = spawn(process.execPath, [resolve(output, 'server/index.mjs')], {
  cwd: output,
  env: { PATH: process.env.PATH, NODE_ENV: 'production', HOST: '127.0.0.1', PORT: '0', MSW: 'false', DATABASE_URL: 'postgresql://synthetic:synthetic@127.0.0.1:1/never_connect' },
  stdio: ['ignore', 'pipe', 'pipe'],
})
const exited = once(child, 'exit')
try {
  const url = await new Promise((resolveUrl, reject) => {
    const timer = setTimeout(() => reject(new Error('Server readiness timeout')), 15000)
    child.once('error', reject)
    child.once('exit', (code) => { clearTimeout(timer); reject(new Error(`Server exited ${code}`)) })
    const collect = (chunk) => {
      logs += chunk.toString()
      const match = logs.match(/http:\/\/127\.0\.0\.1:(\d+)/)
      if (match) { clearTimeout(timer); resolveUrl(`http://127.0.0.1:${match[1]}`) }
    }
    child.stdout.on('data', collect)
    child.stderr.on('data', collect)
  })
  for (let index = 0; index < 2; index += 1) {
    const response = await fetch(`${url}/__repair_cold_load_no_database__`, { signal: AbortSignal.timeout(15000) })
    const html = await response.text()
    console.log(JSON.stringify({ output, request: index + 1, status: response.status, bytes: Buffer.byteLength(html) }))
    assert.equal(response.status, 404, `Expected actual app not-found SSR, got ${response.status}; ${logs}`)
    assert.match(html, /AlphaRunner/)
    assert.doesNotMatch(logs, /llhttp|ENOENT|Unhandled/)
  }
} finally {
  child.kill('SIGTERM')
  await exited
  console.log(logs)
}
