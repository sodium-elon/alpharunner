import { afterEach, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  enabled: true,
  imported: vi.fn(),
  listen: vi.fn(),
  close: vi.fn(),
}))
vi.mock('../data', () => ({ isMockMode: () => mocks.enabled }))
vi.mock('../server', () => {
  mocks.imported()
  return { mockServer: { listen: mocks.listen, close: mocks.close } }
})

afterEach(async () => {
  const { closeMockServer } = await import('../setup')
  await closeMockServer()
  mocks.enabled = true
  vi.clearAllMocks()
  vi.resetModules()
})

it('does not import the MSW server when mocks are disabled, including teardown', async () => {
  mocks.enabled = false
  const { initializeMockServer, closeMockServer } = await import('../setup')
  await initializeMockServer()
  await closeMockServer()
  expect(mocks.imported).not.toHaveBeenCalled()
  expect(mocks.listen).not.toHaveBeenCalled()
})

it('awaits one initialization for concurrent callers and can restart after close', async () => {
  const { initializeMockServer, closeMockServer } = await import('../setup')
  await Promise.all([initializeMockServer(), initializeMockServer()])
  expect(mocks.listen).toHaveBeenCalledExactlyOnceWith({ onUnhandledFrame: 'warn' })
  await closeMockServer()
  expect(mocks.close).toHaveBeenCalledOnce()
  await initializeMockServer()
  expect(mocks.listen).toHaveBeenCalledTimes(2)
})

it('propagates initialization errors and permits a retry', async () => {
  mocks.listen.mockImplementationOnce(() => { throw new Error('listen failed') })
  const { initializeMockServer } = await import('../setup')
  await expect(initializeMockServer()).rejects.toThrow('listen failed')
  await initializeMockServer()
  expect(mocks.listen).toHaveBeenCalledTimes(2)
})
