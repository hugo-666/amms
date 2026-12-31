import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { createApp, defineComponent, h, withDirectives, type App, type Directive } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { vPermission, vRole } from '../permission'
import { usePermissionStore } from '@/stores/permission'

describe('v-permission / v-role directives', () => {
  let host: HTMLDivElement
  let app: App | null = null

  const mountWith = (directive: Directive<HTMLElement, string | string[]>, value: string | string[]) => {
    const Root = defineComponent({
      render: () => withDirectives(h('button', { class: 'target' }, 'action'), [[directive, value]]),
    })
    app = createApp(Root)
    app.mount(host)
  }

  beforeEach(() => {
    setActivePinia(createPinia())
    host = document.createElement('div')
    document.body.appendChild(host)
  })

  afterEach(() => {
    app?.unmount()
    app = null
    host.remove()
  })

  it('keeps the element when the permission matches', () => {
    usePermissionStore().apply([], ['system:account:list'])
    mountWith(vPermission, 'system:account:list')
    expect(host.querySelector('.target')).not.toBeNull()
  })

  it('removes the element when the permission is missing', () => {
    usePermissionStore().apply([], ['system:role:list'])
    mountWith(vPermission, 'system:account:list')
    expect(host.querySelector('.target')).toBeNull()
  })

  it('accepts any-of lists and wildcard grants', () => {
    usePermissionStore().apply([], ['system:*'])
    mountWith(vPermission, ['system:account:list', 'system:role:list'])
    expect(host.querySelector('.target')).not.toBeNull()
  })

  it('v-role checks role codes', () => {
    usePermissionStore().apply(['admin'], [])
    mountWith(vRole, ['admin'])
    expect(host.querySelector('.target')).not.toBeNull()
  })

  it('v-role removes the element for other roles', () => {
    usePermissionStore().apply(['observer'], [])
    mountWith(vRole, ['admin'])
    expect(host.querySelector('.target')).toBeNull()
  })
})
