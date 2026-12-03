import { isMockMode } from './data'
import type { mockServer } from './server'

type MockGlobalState = typeof globalThis & {
  __mswInitialization?: Promise<void>
  __mswServer?: typeof mockServer
}

// Keep the in-flight promise across HMR and await interception before serving requests.
// Importing MSW itself is unsafe in a production bundle when mocks are disabled.
export async function initializeMockServer() {
  if (!isMockMode()) return
  const state = globalThis as MockGlobalState
  if (!state.__mswInitialization) {
    state.__mswInitialization = import('./server').then(({ mockServer: server }) => {
      server.listen({ onUnhandledFrame: 'warn' })
      state.__mswServer = server
    }).catch((error: unknown) => {
      delete state.__mswInitialization
      throw error
    })
  }
  await state.__mswInitialization
}

export async function closeMockServer() {
  const state = globalThis as MockGlobalState
  try {
    await state.__mswInitialization
    state.__mswServer?.close()
  } finally {
    delete state.__mswServer
    delete state.__mswInitialization
  }
}
