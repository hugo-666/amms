import { describe, it, expect, afterEach } from 'vitest'
import {
  HttpModulePolicyService,
  LocalModulePolicyService,
  getModulePolicy,
  loadModulePolicy,
  normalizeModulePolicy,
  setModulePolicy,
  setModulePolicyService,
} from '@/services/modules'

afterEach(() => {
  setModulePolicy({})
  setModulePolicyService(new LocalModulePolicyService())
})

describe('module policy services', () => {
  it('the local service allows everything', async () => {
    const service = new LocalModulePolicyService()
    expect(await service.load()).toEqual({})
  })

  it('normalizes wrapped and flat payloads and drops invalid entries', () => {
    expect(
      normalizeModulePolicy({
        modules: { marketplace: { enabled: false }, bad: { enabled: 'no' } },
      })
    ).toEqual({ marketplace: { enabled: false } })
    expect(
      normalizeModulePolicy({ aboutPage: { enabled: true, locked: true }, junk: 1 })
    ).toEqual({ aboutPage: { enabled: true, locked: true } })
    expect(normalizeModulePolicy(null)).toEqual({})
    expect(normalizeModulePolicy([])).toEqual({})
  })

  it('http service requests the scoped endpoint', async () => {
    const calls: string[] = []
    const fetchImpl = (async (url: string) => {
      calls.push(url)
      return {
        ok: true,
        json: async () => ({ modules: { marketplace: { enabled: false } } }),
      }
    }) as unknown as typeof fetch
    const service = new HttpModulePolicyService({ apiBase: 'https://api.test/', fetchImpl })
    expect(await service.load('admin')).toEqual({ marketplace: { enabled: false } })
    expect(calls[0]).toBe('https://api.test/modules?scope=admin')
  })

  it('http service throws on non-ok responses', async () => {
    const fetchImpl = (async () => ({ ok: false, status: 500 })) as unknown as typeof fetch
    const service = new HttpModulePolicyService({ apiBase: 'https://api.test', fetchImpl })
    await expect(service.load()).rejects.toThrow('500')
  })

  it('loadModulePolicy falls back to an empty policy on failure', async () => {
    setModulePolicyService({
      load: async () => {
        throw new Error('offline')
      },
    })
    expect(await loadModulePolicy('admin')).toEqual({})
    expect(getModulePolicy()).toEqual({})
  })

  it('loadModulePolicy stores the loaded policy', async () => {
    setModulePolicyService({ load: async () => ({ marketplace: { enabled: false } }) })
    expect(await loadModulePolicy()).toEqual({ marketplace: { enabled: false } })
    expect(getModulePolicy()).toEqual({ marketplace: { enabled: false } })
  })
})
