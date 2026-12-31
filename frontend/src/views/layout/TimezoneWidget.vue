<template>
  <el-popover
    v-model:visible="visible"
    placement="bottom-end"
    :width="272"
    trigger="click"
    popper-class="timezone-popper"
  >
    <template #reference>
      <el-icon
        class="header-action tz-trigger"
        role="button"
        tabindex="0"
        :aria-label="t('header.widgets.timezone')"
        :title="t('header.widgets.timezone')"
        @keydown.enter="visible = !visible"
      >
        <Clock />
      </el-icon>
    </template>

    <div class="tz-panel">
      <div class="tz-panel-head">
        <el-icon class="tz-head-icon"><Monitor /></el-icon>
        <div class="tz-head-info">
          <span class="tz-head-zone">{{ zoneShortLabel }}</span>
          <span class="tz-head-time">{{ currentTime }}</span>
        </div>
      </div>
      <button
        v-for="zone in TIME_ZONES"
        :key="zone.value"
        type="button"
        class="tz-item"
        :class="{ active: zone.value === currentZone }"
        @click="selectZone(zone.value)"
      >
        <span class="tz-item-info">
          <span class="tz-item-name">{{ t(`common.timeZoneNames.${zone.value}`) }}</span>
          <span class="tz-item-time">{{ formatZonedDateTime(now, zone.value) }}</span>
        </span>
        <el-icon v-if="zone.value === currentZone" class="tz-item-check"><Check /></el-icon>
      </button>
    </div>
  </el-popover>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { ElMessage } from 'element-plus'
import { Check, Clock, Monitor } from 'lucide-vue-next'
import { usePreferencesStore } from '@/stores/preferences'
import { TIME_ZONES, formatZonedDateTime, timeZoneShortLabel } from './utils/time-utils'

const { t } = useI18n()
const prefsStore = usePreferencesStore()
const prefs = prefsStore.prefs

const visible = ref(false)
const now = ref(new Date())
let timer: ReturnType<typeof setInterval> | null = null

const currentZone = computed(() => prefs.timezone)
const zoneShortLabel = computed(() => timeZoneShortLabel(currentZone.value))
const currentTime = computed(() => formatZonedDateTime(now.value, currentZone.value))

const selectZone = (zone: string) => {
  visible.value = false
  if (zone === prefs.timezone) return
  prefs.timezone = zone
  ElMessage.success(t('message.timezoneSwitched', { zone: timeZoneShortLabel(zone) }))
}

onMounted(() => {
  timer = setInterval(() => {
    now.value = new Date()
  }, 1000)
})

onUnmounted(() => {
  if (timer) clearInterval(timer)
})
</script>

<style scoped lang="scss">
// Rendered inside a popover trigger, so the trigger styles live here (same look as other header icons).
.header-action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  color: var(--amms-header-text);
  cursor: pointer;
  transition: color 0.2s;
  outline: none;

  &:hover {
    color: var(--amms-header-hover);
  }
}

.tz-panel {
  margin: -12px;
}

.tz-panel-head {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  border-bottom: 1px solid var(--amms-border);
}

.tz-head-icon {
  font-size: 18px;
  color: var(--amms-primary);
  flex-shrink: 0;
}

.tz-head-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.tz-head-zone {
  font-size: 12px;
  color: var(--amms-text-secondary);
}

.tz-head-time {
  font-size: 15px;
  font-weight: 600;
  color: var(--amms-text-main);
  font-variant-numeric: tabular-nums;
}

.tz-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  padding: 9px 14px;
  border: none;
  background: transparent;
  font: inherit;
  text-align: left;
  color: var(--amms-text-main);
  cursor: pointer;
  transition: background 0.2s;

  &:hover {
    background: var(--amms-pref-card);
  }

  &.active .tz-item-name {
    color: var(--amms-primary);
    font-weight: 600;
  }
}

.tz-item-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.tz-item-name {
  font-size: 13px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tz-item-time {
  font-size: 12px;
  color: var(--amms-text-muted);
  font-variant-numeric: tabular-nums;
}

.tz-item-check {
  font-size: 15px;
  color: var(--amms-primary);
  flex-shrink: 0;
}
</style>
