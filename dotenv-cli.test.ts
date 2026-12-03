import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { expect, it } from 'vitest'

it('uses the unambiguous dotenv-cli alias for every env-wrapped script', () => {
  const { scripts } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'))
  const wrapped = Object.values(scripts).filter((script) => /^dotenv(?:-cli)? -e /.test(String(script))) as string[]
  expect(wrapped.length).toBeGreaterThan(0)
  for (const script of wrapped) expect(script).toMatch(/^dotenv-cli -e /)
})

it('loads and expands a fixture env with the declared script CLI, preserving child status', () => {
  const { scripts } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'))
  const binary = scripts['build:prod'].split(' ')[0]
  const dir = mkdtempSync(join(tmpdir(), 'dotenv-alias-'))
  try {
    const envFile = join(dir, 'fixture.env')
    writeFileSync(envFile, 'REPAIR_MARKER=verified\nREPAIR_EXPANDED=${REPAIR_MARKER}-expanded\n')
    const probe = spawnSync(join(process.cwd(), 'node_modules/.bin', binary), [
      '-e', envFile, '--', process.execPath, '-e',
      'console.log(JSON.stringify([process.env.REPAIR_MARKER, process.env.REPAIR_EXPANDED]));process.exit(23)',
    ], { encoding: 'utf8', env: { PATH: process.env.PATH } })
    expect(probe.status, probe.stderr || probe.stdout).toBe(23)
    expect(JSON.parse(probe.stdout)).toEqual(['verified', 'verified-expanded'])
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
