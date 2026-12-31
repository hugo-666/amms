<template>
  <div class="pref-panel-body">
    <!-- Theme -->
    <section class="pref-section">
      <div class="pref-section-title">{{ t('pref.sections.theme') }}</div>
      <div class="pref-mode-grid">
        <div
          v-for="mode in themeModes"
          :key="mode.value"
          class="pref-mode-item"
          @click="prefs.themeMode = mode.value"
        >
          <div class="pref-mode-card" :class="{ active: prefs.themeMode === mode.value }">
            <el-icon><component :is="mode.icon" /></el-icon>
          </div>
          <span class="pref-mode-label">{{ t(mode.label) }}</span>
        </div>
      </div>
      <div class="pref-row" style="margin-top: 12px">
        <span class="pref-row-label">{{ t('pref.labels.darkSidebar') }}</span>
        <el-switch v-model="prefs.darkSidebar" />
      </div>
      <div class="pref-row">
        <span class="pref-row-label">{{ t('pref.labels.darkHeader') }}</span>
        <el-switch v-model="prefs.darkHeader" />
      </div>
    </section>

    <!-- Built-in themes -->
    <section class="pref-section">
      <div class="pref-section-title">{{ t('pref.sections.builtinThemes') }}</div>
      <div class="pref-theme-grid">
        <div
          v-for="theme in BUILTIN_THEMES"
          :key="theme.key"
          class="pref-theme-item"
          @click="selectTheme(theme)"
        >
          <div
            class="pref-theme-swatch"
            :class="{ active: prefs.builtinTheme === theme.key }"
          >
            <span
              v-if="!theme.custom"
              class="pref-theme-color"
              :style="{ background: theme.color }"
            />
            <el-color-picker
              v-else
              v-model="customPrimaryModel"
              class="pref-theme-custom"
              size="small"
              :predefine="customPalette"
            />
          </div>
          <span class="pref-theme-label">{{ t(`pref.themes.${theme.key}`) }}</span>
        </div>
      </div>
      <div class="pref-hint">{{ t('pref.hints.customTheme') }}</div>
    </section>

    <!-- Corner radius -->
    <section class="pref-section">
      <div class="pref-section-title">{{ t('pref.sections.radius') }}</div>
      <SegmentedControl v-model="prefs.radius" :options="radiusOptions" />
    </section>

    <!-- Font size -->
    <section class="pref-section">
      <div class="pref-section-title">{{ t('pref.sections.fontSize') }}</div>
      <div class="pref-row">
        <span class="pref-row-label">px</span>
        <div class="pref-row-control">
          <el-input-number v-model="prefs.fontSize" :min="FONT_SIZE_MIN" :max="FONT_SIZE_MAX" size="small" controls-position="right" />
        </div>
      </div>
      <div class="pref-hint">{{ t('pref.hints.fontSize') }}</div>
    </section>

    <!-- Other -->
    <section class="pref-section">
      <div class="pref-section-title">{{ t('pref.sections.other') }}</div>
      <div class="pref-row">
        <span class="pref-row-label">{{ t('pref.labels.colorWeak') }}</span>
        <el-switch v-model="prefs.colorWeak" />
      </div>
      <div class="pref-row">
        <span class="pref-row-label">{{ t('pref.labels.grayMode') }}</span>
        <el-switch v-model="prefs.grayMode" />
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { Moon, Sun, SunMoon } from 'lucide-vue-next'
import { computed, type Component } from 'vue'
import { useI18n } from 'vue-i18n'
import SegmentedControl from './SegmentedControl.vue'
import {
  BUILTIN_THEMES,
  FONT_SIZE_MAX,
  FONT_SIZE_MIN,
  RADIUS_PX,
  resolveCustomPrimary,
  type ThemeMode,
  type ThemeSwatch,
} from '@/config/preferences'
import { usePreferencesStore } from '@/stores/preferences'

const { t } = useI18n()
const prefsStore = usePreferencesStore()
const prefs = prefsStore.prefs

const themeModes: { value: ThemeMode; label: string; icon: Component }[] = [
  { value: 'light', label: 'pref.themeModes.light', icon: Sun },
  { value: 'dark', label: 'pref.themeModes.dark', icon: Moon },
  { value: 'auto', label: 'pref.themeModes.auto', icon: SunMoon },
]

/** Preset palette for the custom color picker. */
const customPalette = [
  '#0960bd',
  '#722ed1',
  '#f5319d',
  '#fadb14',
  '#2f54eb',
  '#52c41a',
  '#434343',
  '#237804',
  '#1d39c4',
  '#fa8c16',
  '#f5222d',
  '#141414',
  '#64748b',
  '#13c2c2',
  '#eb2f96',
  '#faad14',
  '#a0d911',
  '#1677ff',
  '#08979c',
  '#9254de',
  '#40a9ff',
  '#73d13d',
]

/**
 * Custom accent color: invalid values fall back to the default primary.
 * Selecting a color switches the built-in theme to "custom" immediately.
 */
const customPrimaryModel = computed<string | null>({
  get: () => prefs.customPrimary,
  set: (value) => {
    const next = resolveCustomPrimary(value ?? '')
    if (prefs.customPrimary !== next) prefs.customPrimary = next
    prefs.builtinTheme = 'custom'
  },
})

function selectTheme(theme: ThemeSwatch) {
  prefs.builtinTheme = theme.key
}

const radiusOptions = Object.keys(RADIUS_PX).map((value) => ({
  value,
  label: `${RADIUS_PX[value]}px`,
}))
</script>
