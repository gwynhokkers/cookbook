import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { createAI, provider } = vi.hoisted(() => {
  const provider = { languageModel: vi.fn((modelId: string) => ({ modelId })) }
  return { createAI: vi.fn(() => provider), provider }
})

vi.mock('agents/models/ai-sdk', () => ({ createAI }))

const { getWorkersAi } = await import('../../../server/utils/workersAi')

const ENV_KEYS = [
  'NUXT_HUB_CLOUDFLARE_ACCOUNT_ID',
  'NUXT_HUB_CLOUDFLARE_API_TOKEN',
  'NUXT_HUB_CLOUDFLARE_GATEWAY_ID',
  'NUXT_HUB_CLOUDFLARE_GATEWAY_AUTH_TOKEN'
]

function eventWith(env: Record<string, unknown>) {
  return { context: { cloudflare: { env } } } as Parameters<typeof getWorkersAi>[0]
}

beforeEach(() => {
  createAI.mockClear()
  provider.languageModel.mockClear()
  for (const key of [...ENV_KEYS, 'AI']) {
    vi.stubEnv(key, undefined)
  }
})

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('getWorkersAi().languageModel', () => {
  it('uses REST credentials and the gateway id when account id and token are set', () => {
    const model = getWorkersAi(eventWith({
      NUXT_HUB_CLOUDFLARE_ACCOUNT_ID: 'acct-1',
      NUXT_HUB_CLOUDFLARE_API_TOKEN: 'token-1',
      NUXT_HUB_CLOUDFLARE_GATEWAY_ID: 'cookbook'
    })).languageModel('@cf/meta/llama-3.3-70b-instruct-fp8-fast')

    expect(createAI).toHaveBeenCalledWith({
      accountId: 'acct-1',
      apiToken: 'token-1',
      id: 'cookbook'
    })
    expect(provider.languageModel).toHaveBeenCalledWith('@cf/meta/llama-3.3-70b-instruct-fp8-fast')
    expect(model).toEqual({ modelId: '@cf/meta/llama-3.3-70b-instruct-fp8-fast' })
  })

  it('passes the AI binding through unwrapped when only the binding is available', () => {
    const binding = { run: vi.fn(), fetch: vi.fn() }

    getWorkersAi(eventWith({
      AI: binding,
      NUXT_HUB_CLOUDFLARE_GATEWAY_ID: 'cookbook'
    })).languageModel('@cf/meta/llama-3.3-70b-instruct-fp8-fast')

    expect(createAI).toHaveBeenCalledTimes(1)
    const settings = (createAI.mock.calls[0] as unknown[])[0] as Record<string, unknown>
    expect(settings.binding).toBe(binding)
    expect(settings.id).toBe('cookbook')
    expect(settings).not.toHaveProperty('accountId')
  })

  it('throws a 500 when neither REST credentials nor a binding are available', () => {
    expect(() => getWorkersAi(eventWith({})).languageModel('@cf/meta/llama-3.3-70b-instruct-fp8-fast'))
      .toThrow(expect.objectContaining({
        statusCode: 500,
        statusMessage: expect.stringContaining('Humphry AI is not configured')
      }))
    expect(createAI).not.toHaveBeenCalled()
  })
})

describe('getWorkersAi().client', () => {
  it('routes binding runs through AI Gateway when a gateway id is configured', async () => {
    const binding = { run: vi.fn(async () => ({ response: 'ok' })) }

    const client = await getWorkersAi(eventWith({
      AI: binding,
      NUXT_HUB_CLOUDFLARE_GATEWAY_ID: 'cookbook'
    })).client()
    await client.run('@cf/vision', { prompt: 'a' })
    await client.runTextModel('@cf/text', { prompt: 'b' })

    expect(binding.run).toHaveBeenNthCalledWith(1, '@cf/vision', { prompt: 'a' }, { gateway: { id: 'cookbook' } })
    expect(binding.run).toHaveBeenNthCalledWith(2, '@cf/text', { prompt: 'b' }, { gateway: { id: 'cookbook' } })
  })

  it('calls the binding without gateway options when no gateway id is configured', async () => {
    const binding = { run: vi.fn(async () => ({ response: 'ok' })) }

    const client = await getWorkersAi(eventWith({ AI: binding })).client()
    await client.run('@cf/vision', { prompt: 'a' })

    expect(binding.run).toHaveBeenCalledWith('@cf/vision', { prompt: 'a' })
  })
})
