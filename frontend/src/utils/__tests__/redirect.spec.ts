import { describe, it, expect } from 'vitest'
import { isSafeRedirect } from '../redirect'

describe('isSafeRedirect', () => {
  it('accepts in-app absolute paths', () => {
    expect(isSafeRedirect('/system/account')).toBe(true)
    expect(isSafeRedirect('/workbench?tab=1')).toBe(true)
  })

  it('rejects external, protocol-relative and login targets', () => {
    expect(isSafeRedirect('https://evil.example.com')).toBe(false)
    expect(isSafeRedirect('//evil.example.com')).toBe(false)
    expect(isSafeRedirect('/login')).toBe(false)
    expect(isSafeRedirect('workbench')).toBe(false)
    expect(isSafeRedirect('')).toBe(false)
    expect(isSafeRedirect(null)).toBe(false)
    expect(isSafeRedirect(undefined)).toBe(false)
    expect(isSafeRedirect(['/workbench'])).toBe(false)
  })
})
