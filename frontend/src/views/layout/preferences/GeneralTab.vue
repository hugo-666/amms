<template>
  <div class="pref-panel-body">
    <!-- General -->
    <section class="pref-section">
      <div class="pref-section-title">{{ t('pref.sections.general') }}</div>
      <div class="pref-row">
        <span class="pref-row-label">{{ t('pref.labels.language') }}</span>
        <el-select v-model="prefs.locale" class="pref-select" size="small">
          <el-option
            v-for="locale in SUPPORTED_LOCALES"
            :key="locale.value"
            :label="locale.nativeLabel"
            :value="locale.value"
          />
        </el-select>
      </div>
      <div class="pref-row">
        <span class="pref-row-label">{{ t('pref.labels.timezone') }}</span>
        <el-select v-model="prefs.timezone" class="pref-select" size="small">
          <el-option
            v-for="zone in TIME_ZONES"
            :key="zone.value"
            :label="t(`common.timeZoneNames.${zone.value}`)"
            :value="zone.value"
          />
        </el-select>
      </div>
      <div class="pref-row">
        <span class="pref-row-label">{{ t('pref.labels.watermark') }}</span>
        <el-switch v-model="prefs.watermark" />
      </div>
    </section>

    <!-- Header widgets: each icon button has its own module switch plus placement -->
    <section ref="widgetListRef" class="pref-section">
      <div class="pref-section-title">{{ t('pref.sections.headerWidgets') }}</div>
      <div
        v-for="(widget, index) in orderedWidgets"
        :key="widget.key"
        :data-widget-key="widget.key"
        class="pref-row pref-widget-row"
        :class="{
          'is-disabled': widgetDisabled(widget),
          'is-dragging': dragActive && draggingKey === widget.key,
          'is-shifting': dragActive && rowShift(index) !== 0,
        }"
        :style="rowStyle(index)"
      >
        <span
          class="widget-drag-handle"
          :title="t('pref.hints.dragReorder')"
          @pointerdown="onPointerDown($event, widget.key)"
        >
          <el-icon><Grip /></el-icon>
        </span>
        <span class="pref-row-label">{{ t(widget.label) }}</span>
        <div class="pref-row-control">
          <el-switch
            :model-value="modulesStore.enabled(widget.module)"
            :disabled="!modulesStore.editable(widget.module)"
            @update:model-value="setModule(widget.module, $event)"
          />
          <el-select
            v-model="prefs.widgets[widget.key]"
            class="pref-select is-compact"
            size="small"
            :disabled="widgetDisabled(widget) || prefs.widgetsToTabBar"
          >
            <el-option
              v-for="option in placementOptionsFor(widget.key)"
              :key="option.value"
              :label="t(option.label)"
              :value="option.value"
            />
          </el-select>
        </div>
      </div>
    </section>

    <!-- Animation -->
    <section class="pref-section">
      <div class="pref-section-title">{{ t('pref.sections.animation') }}</div>
      <div class="pref-row">
        <span class="pref-row-label">{{ t('pref.labels.progressBar') }}</span>
        <el-switch v-model="prefs.progressBar" />
      </div>
      <div class="pref-row">
        <span class="pref-row-label">{{ t('pref.labels.pageLoading') }}</span>
        <el-switch v-model="prefs.pageLoading" />
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onUnmounted, ref, type CSSProperties } from 'vue'
import { useI18n } from 'vue-i18n'
import { Grip } from 'lucide-vue-next'
import { SUPPORTED_LOCALES } from '@/locales'
import { TIME_ZONES } from '@/views/layout/utils/time-utils'
import { HEADER_WIDGETS, type HeaderWidgetDescriptor } from '@/views/layout/header/registry'
import { usePreferencesStore } from '@/stores/preferences'
import { useModulesStore } from '@/stores/modules'
import { placementOptionsFor } from './options'
import { reorderWidgetOrder, sortByWidgetOrder } from '@/config/preferences'

const { t } = useI18n()
const prefsStore = usePreferencesStore()
const modulesStore = useModulesStore()
const prefs = prefsStore.prefs

const orderedWidgets = computed(() => sortByWidgetOrder(HEADER_WIDGETS, prefs.widgetOrder))

const setModule = (key: string, value: boolean) => {
  modulesStore.setEnabled(key, value)
}

// Rows owned by a disabled module are visible but locked, so the effective state stays obvious.
const widgetDisabled = (widget: HeaderWidgetDescriptor): boolean =>
  !modulesStore.enabled(widget.module)

// Pointer-based reorder: pointer listeners live only during a drag, frames are
// coalesced with rAF, and the order is written once on release.
const widgetListRef = ref<HTMLElement | null>(null)
const dragActive = ref(false)
const draggingKey = ref('')
const dragOffsetY = ref(0)
const dragTargetIndex = ref(-1)

interface DragSession {
  key: string
  pointerId: number
  handle: HTMLElement
  startY: number
  currentY: number
  step: number
  fromIndex: number
  started: boolean
}
let session: DragSession | null = null
let rafId = 0

const rowShift = (index: number): number => {
  if (!session || !dragActive.value || !session.started) return 0
  const from = session.fromIndex
  const target = dragTargetIndex.value
  if (target > from && index > from && index <= target) return -session.step
  if (target < from && index >= target && index < from) return session.step
  return 0
}

const rowStyle = (index: number): CSSProperties | undefined => {
  if (!session || !dragActive.value || !session.started) return undefined
  const y = session.key === orderedWidgets.value[index]?.key ? dragOffsetY.value : rowShift(index)
  return y ? { transform: `translate3d(0, ${y}px, 0)` } : undefined
}

const flushFrame = () => {
  rafId = 0
  if (!session) return
  const delta = session.currentY - session.startY
  if (!session.started) {
    if (Math.abs(delta) < 4) return
    session.started = true
    draggingKey.value = session.key
    dragActive.value = true
  }
  dragOffsetY.value = delta
  const count = orderedWidgets.value.length
  const target = Math.min(count - 1, Math.max(0, session.fromIndex + Math.round(delta / session.step)))
  dragTargetIndex.value = target
}

const onPointerMove = (event: PointerEvent) => {
  if (!session || event.pointerId !== session.pointerId) return
  session.currentY = event.clientY
  if (!rafId) rafId = requestAnimationFrame(flushFrame)
}

const teardownDrag = () => {
  if (rafId) {
    cancelAnimationFrame(rafId)
    rafId = 0
  }
  if (session) {
    const { handle, pointerId } = session
    window.removeEventListener('pointermove', onPointerMove)
    window.removeEventListener('pointerup', onPointerUp)
    window.removeEventListener('pointercancel', onPointerCancel)
    handle.removeEventListener('lostpointercapture', onPointerCancel)
    if (handle.hasPointerCapture?.(pointerId)) handle.releasePointerCapture(pointerId)
    session = null
  }
  dragActive.value = false
  draggingKey.value = ''
  dragOffsetY.value = 0
  dragTargetIndex.value = -1
}

const onPointerUp = (event: PointerEvent) => {
  if (!session || event.pointerId !== session.pointerId) return
  if (rafId) {
    cancelAnimationFrame(rafId)
    rafId = 0
  }
  flushFrame()
  const { key, started } = session
  const targetKey = dragTargetIndex.value >= 0 ? orderedWidgets.value[dragTargetIndex.value]?.key : undefined
  teardownDrag()
  if (started && targetKey && targetKey !== key) {
    prefs.widgetOrder = reorderWidgetOrder(prefs.widgetOrder, key, targetKey)
  }
}

const onPointerCancel = (event: PointerEvent) => {
  if (session && event.pointerId === session.pointerId) teardownDrag()
}

const onPointerDown = (event: PointerEvent, key: string) => {
  if (event.pointerType === 'mouse' && event.button !== 0) return
  const handle = event.currentTarget as HTMLElement | null
  const rows = Array.from(widgetListRef.value?.querySelectorAll('.pref-widget-row') ?? []) as HTMLElement[]
  const fromIndex = rows.findIndex((row) => row.dataset.widgetKey === key)
  if (!handle || fromIndex < 0) return
  event.preventDefault()
  const step =
    rows.length > 1
      ? Math.abs(rows[1].getBoundingClientRect().top - rows[0].getBoundingClientRect().top) ||
        rows[0].getBoundingClientRect().height ||
        52
      : rows[0].getBoundingClientRect().height || 52

  handle.setPointerCapture?.(event.pointerId)
  session = {
    key,
    pointerId: event.pointerId,
    handle,
    startY: event.clientY,
    currentY: event.clientY,
    step,
    fromIndex,
    started: false,
  }
  dragTargetIndex.value = fromIndex
  window.addEventListener('pointermove', onPointerMove)
  window.addEventListener('pointerup', onPointerUp)
  window.addEventListener('pointercancel', onPointerCancel)
  handle.addEventListener('lostpointercapture', onPointerCancel)
}

onUnmounted(teardownDrag)
</script>

<style scoped lang="scss">
.pref-widget-row {
  gap: 8px;
  transition: transform 0.16s ease;

  .widget-drag-handle {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 16px;
    height: 28px;
    flex-shrink: 0;
    color: var(--amms-text-muted);
    cursor: grab;
    user-select: none;
    touch-action: none;

    .el-icon {
      font-size: 15px;
    }

    &:hover {
      color: var(--amms-primary);
    }

    &:active {
      cursor: grabbing;
    }
  }

  .pref-row-label {
    flex: 1;
    flex-shrink: 1;
  }

  &.is-dragging {
    position: relative;
    z-index: 2;
    opacity: 0.92;
    transition: none;
    will-change: transform;
    box-shadow: 0 6px 18px rgba(0, 0, 0, 0.18);
  }

  &.is-shifting {
    will-change: transform;
  }
}
</style>
