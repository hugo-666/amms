import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { createApp, defineComponent, h, nextTick, type App } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import i18n from '@/locales'
import { usePreferencesStore } from '@/stores/preferences'
import { DEFAULT_PREFERENCES } from '@/config/preferences'
import GeneralTab from '../GeneralTab.vue'

const stub = (tag: string) =>
  defineComponent({
    name: tag,
    setup(_, { slots }) {
      return () => h(tag, slots.default?.())
    },
  })

const ELEMENT_STUBS: Record<string, ReturnType<typeof stub>> = {
  'el-switch': stub('el-switch'),
  'el-select': stub('el-select'),
  'el-option': stub('el-option'),
  'el-tooltip': stub('el-tooltip'),
  'el-icon': stub('el-icon'),
}

const STEP = 52
const pointerEvent = (type: string, clientY: number): PointerEvent => {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientY, button: 0 }) as PointerEvent
  Object.defineProperty(event, 'pointerId', { value: 1 })
  Object.defineProperty(event, 'pointerType', { value: 'mouse' })
  return event
}

describe('GeneralTab widget pointer reorder', () => {
  let host: HTMLDivElement
  let app: App
  let prefs: ReturnType<typeof usePreferencesStore>['prefs']
  let frames: FrameRequestCallback[]

  beforeEach(() => {
    localStorage.clear()
    frames = []
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => frames.push(cb))
    vi.stubGlobal('cancelAnimationFrame', () => {})
    const pinia = createPinia()
    setActivePinia(pinia)
    host = document.createElement('div')
    document.body.appendChild(host)
    app = createApp(GeneralTab)
    app.use(pinia)
    app.use(i18n)
    for (const [name, component] of Object.entries(ELEMENT_STUBS)) {
      app.component(name, component)
    }
    app.mount(host)
    prefs = usePreferencesStore().prefs
  })

  afterEach(() => {
    app.unmount()
    host.remove()
    vi.unstubAllGlobals()
  })

  const rows = () => Array.from(host.querySelectorAll('.pref-widget-row')) as HTMLElement[]

  // Give each row a deterministic vertical position so stride calculation is testable.
  const layoutRows = () => {
    rows().forEach((row, index) => {
      row.getBoundingClientRect = () =>
        ({ top: index * STEP, height: 44, bottom: index * STEP + 44, left: 0, right: 200, width: 200, x: 0, y: index * STEP, toJSON: () => ({}) }) as DOMRect
    })
  }

  const runFrames = () => {
    const queued = frames.splice(0)
    queued.forEach((cb) => cb(0))
  }

  it('renders one row per widget with a grip handle', () => {
    expect(rows()).toHaveLength(DEFAULT_PREFERENCES.widgetOrder.length)
    for (const row of rows()) {
      expect(row.querySelector('.widget-drag-handle')).toBeTruthy()
      expect(row.getAttribute('draggable')).toBeNull()
    }
  })

  it('reorders widgets on pointer release and persists exactly once', async () => {
    layoutRows()
    const [first] = rows()
    const handle = first.querySelector('.widget-drag-handle') as HTMLElement
    const setItem = vi.spyOn(Storage.prototype, 'setItem')

    handle.dispatchEvent(pointerEvent('pointerdown', 0))
    handle.dispatchEvent(pointerEvent('pointermove', 40))
    handle.dispatchEvent(pointerEvent('pointermove', 90))
    handle.dispatchEvent(pointerEvent('pointermove', 104))
    runFrames()
    await nextTick()

    expect(prefs.widgetOrder).toEqual(DEFAULT_PREFERENCES.widgetOrder)
    expect(setItem).not.toHaveBeenCalled()
    expect(rows()[0].style.transform).toContain('translate3d(0, 104px, 0)')
    expect(rows()[1].style.transform).toContain(`translate3d(0, -${STEP}px, 0)`)

    handle.dispatchEvent(pointerEvent('pointerup', 104))
    await nextTick()

    expect(prefs.widgetOrder.slice(0, 3)).toEqual(['preferences', 'theme', 'search'])
    const updated = rows()
    expect(updated[2].querySelector('.pref-row-label')?.textContent).toContain('Global Search')
    expect(setItem).toHaveBeenCalledTimes(1)
    expect(JSON.parse(localStorage.getItem('amms-preferences') as string).widgetOrder.slice(0, 3)).toEqual(
      ['preferences', 'theme', 'search']
    )
    setItem.mockRestore()
  })

  it('coalesces multiple pointermove events into a single frame', () => {
    layoutRows()
    const handle = rows()[0].querySelector('.widget-drag-handle') as HTMLElement
    handle.dispatchEvent(pointerEvent('pointerdown', 0))
    handle.dispatchEvent(pointerEvent('pointermove', 20))
    handle.dispatchEvent(pointerEvent('pointermove', 40))
    handle.dispatchEvent(pointerEvent('pointermove', 60))
    expect(frames).toHaveLength(1)
    handle.dispatchEvent(pointerEvent('pointercancel', 60))
    expect(frames).toHaveLength(1)
  })

  it('leaves the order untouched when a drag is cancelled', async () => {
    layoutRows()
    const handle = rows()[0].querySelector('.widget-drag-handle') as HTMLElement
    handle.dispatchEvent(pointerEvent('pointerdown', 0))
    handle.dispatchEvent(pointerEvent('pointermove', 104))
    runFrames()
    handle.dispatchEvent(pointerEvent('pointercancel', 104))
    await nextTick()
    expect(prefs.widgetOrder).toEqual(DEFAULT_PREFERENCES.widgetOrder)
    expect(rows()[0].style.transform).toBe('')
  })
})
