import { describe, it, expect } from 'vitest'
import {
  MODULES,
  MODULE_KEYS,
  defaultModuleStates,
  isModuleEditable,
  moduleForPath,
  resolveModuleEnabled,
} from '@/modules'

describe('module catalog', () => {
  it('keys are unique and consistent with the key map', () => {
    const keys = MODULES.map((m) => m.key)
    expect(new Set(keys).size).toBe(keys.length)
    expect([...keys].sort()).toEqual(Object.values(MODULE_KEYS).sort())
    expect(defaultModuleStates()).toEqual(
      Object.fromEntries(MODULES.map((m) => [m.key, m.defaultEnabled]))
    )
  })

  it('page modules declare their routes', () => {
    expect(moduleForPath('/system/account')).toBe('systemManagement')
    expect(moduleForPath('/system/role')).toBe('systemManagement')
    expect(moduleForPath('/project/plughub')).toBe('marketplace')
    expect(moduleForPath('/about')).toBe('aboutPage')
    expect(moduleForPath('/workbench')).toBeUndefined()
  })
})

describe('resolveModuleEnabled', () => {
  it('follows the user preference and defaults to enabled', () => {
    expect(resolveModuleEnabled('marketplace', {})).toBe(true)
    expect(resolveModuleEnabled('marketplace', { marketplace: false })).toBe(false)
    expect(resolveModuleEnabled('unknown-module', {})).toBe(true)
  })

  it('never enables experimental modules', () => {
    expect(resolveModuleEnabled('chartComponents', { chartComponents: true })).toBe(false)
  })

  it('a platform policy can force a module off, overriding the user', () => {
    const policy = { marketplace: { enabled: false } }
    expect(resolveModuleEnabled('marketplace', { marketplace: true }, policy)).toBe(false)
  })

  it('a locked policy rule forces a module on, overriding the user', () => {
    const policy = { marketplace: { enabled: true, locked: true } }
    expect(resolveModuleEnabled('marketplace', { marketplace: false }, policy)).toBe(true)
  })

  it('an unlocked enabled policy keeps the user preference', () => {
    const policy = { marketplace: { enabled: true } }
    expect(resolveModuleEnabled('marketplace', { marketplace: false }, policy)).toBe(false)
  })
})

describe('isModuleEditable', () => {
  it('allows editing regular modules only', () => {
    expect(isModuleEditable('marketplace', {})).toBe(true)
    expect(isModuleEditable('chartComponents', {})).toBe(false)
    expect(isModuleEditable('unknown', {})).toBe(false)
  })

  it('locks modules driven by the platform policy', () => {
    expect(isModuleEditable('marketplace', { marketplace: { enabled: false } })).toBe(false)
    expect(isModuleEditable('marketplace', { marketplace: { enabled: true, locked: true } })).toBe(false)
    expect(isModuleEditable('marketplace', { marketplace: { enabled: true } })).toBe(true)
  })
})
