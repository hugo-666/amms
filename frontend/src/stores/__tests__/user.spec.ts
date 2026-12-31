import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useUserStore } from '../user'

describe('User Store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
  })

  it('logs in with valid credentials', async () => {
    const store = useUserStore()
    expect(await store.login('admin', '123456')).toBe(true)
    expect(store.token).toBeTruthy()
    expect(store.username).toBe('admin')
    expect(localStorage.getItem('amms-token')).toBe(store.token)
  })

  it('rejects a wrong password', async () => {
    const store = useUserStore()
    expect(await store.login('admin', 'wrong-password')).toBe(false)
    expect(store.token).toBeNull()
  })

  it('rejects an unknown account', async () => {
    const store = useUserStore()
    expect(await store.login('nobody', '123456')).toBe(false)
    expect(store.token).toBeNull()
  })

  it('fails login with empty credentials', async () => {
    const store = useUserStore()
    expect(await store.login('', '')).toBe(false)
  })

  it('logout clears token, username and storage', async () => {
    const store = useUserStore()
    await store.login('vben', 'vben123')
    store.logout()
    expect(store.token).toBeNull()
    expect(store.username).toBe('')
    expect(localStorage.getItem('amms-token')).toBeNull()
    expect(localStorage.getItem('amms-username')).toBeNull()
  })

  it('restores session from localStorage on init', () => {
    localStorage.setItem('amms-token', 'stored-token')
    localStorage.setItem('amms-username', 'stored-user')
    const store = useUserStore()
    expect(store.token).toBe('stored-token')
    expect(store.username).toBe('stored-user')
  })
})
