<template>
  <div class="pref-panel-body">
    <!-- Layout -->
    <section class="pref-section">
      <div class="pref-section-title">{{ t('pref.sections.layout') }}</div>
      <div class="pref-layout-grid is-two">
        <div
          v-for="option in LAYOUT_OPTIONS"
          :key="option.key"
          class="pref-layout-item"
          :class="{ active: prefs.layoutMode === option.key }"
          @click="prefsStore.setLayoutMode(option.key)"
        >
          <div class="pref-thumb" :class="{ active: prefs.layoutMode === option.key }">
            <template v-if="option.kind === 'vertical'">
              <span class="t-block t-accent t-col-main" />
              <span class="t-block t-body" />
              <span class="t-block t-body t-body-2" />
            </template>
            <template v-else>
              <span class="t-block t-accent t-head" />
              <span class="t-block t-body t-body-full" />
              <span class="t-block t-body t-body-full t-body-2" />
            </template>
          </div>
          <span class="pref-layout-label">{{ t(option.label) }}</span>
        </div>
      </div>
    </section>

    <!-- Sidebar -->
    <section class="pref-section">
      <div class="pref-section-title">{{ t('pref.sections.sidebar') }}</div>
      <div class="pref-row" :class="{ 'is-disabled': !sidebarAvailable }">
        <span class="pref-row-label">{{ t('pref.labels.sidebarDrag') }}</span>
        <el-switch
          :model-value="sidebarAvailable && prefs.sidebarDrag"
          :disabled="!sidebarAvailable"
          @update:model-value="prefs.sidebarDrag = $event"
        />
      </div>
      <div class="pref-row" :class="{ 'is-disabled': !sidebarAvailable }">
        <span class="pref-row-label">{{ t('pref.labels.width') }}</span>
        <div class="pref-row-control">
          <el-input-number
            v-model="prefs.sidebarWidth"
            class="width-number"
            :min="SIDEBAR_WIDTH_MIN"
            :max="SIDEBAR_WIDTH_MAX"
            :step="4"
            size="small"
            :disabled="!sidebarAvailable"
          />
        </div>
      </div>
    </section>

    <!-- Header -->
    <section class="pref-section">
      <div class="pref-section-title">{{ t('pref.sections.header') }}</div>
      <div class="pref-row">
        <span class="pref-row-label">{{ t('pref.labels.showHeader') }}</span>
        <el-switch v-model="prefs.showHeader" />
      </div>
      <div class="pref-row">
        <span class="pref-row-label">
          {{ t('pref.labels.widgetsToTabBar') }}
          <el-tooltip :content="t('pref.hints.widgetsToTabBar')" placement="top">
            <el-icon class="pref-info"><CircleQuestionMark /></el-icon>
          </el-tooltip>
        </span>
        <el-switch
          :model-value="prefs.widgetsToTabBar"
          @update:model-value="prefsStore.setWidgetsToTabBar($event)"
        />
      </div>
    </section>

    <!-- Navigation menu -->
    <section class="pref-section">
      <div class="pref-section-title">{{ t('pref.sections.navigation') }}</div>
      <div class="pref-row">
        <span class="pref-row-label">{{ t('pref.labels.navStyle') }}</span>
        <div class="pref-row-control">
          <SegmentedControl v-model="prefs.navStyle" :options="navStyleOptions" />
        </div>
      </div>
      <div class="pref-row">
        <span class="pref-row-label">{{ t('pref.labels.navAccordion') }}</span>
        <el-switch v-model="prefs.navAccordion" />
      </div>
    </section>

    <!-- Breadcrumb -->
    <section class="pref-section">
      <div class="pref-section-title">{{ t('pref.sections.breadcrumb') }}</div>
      <div class="pref-row" :class="{ 'is-disabled': !breadcrumbAvailable }">
        <span class="pref-row-label">{{ t('pref.labels.showBreadcrumb') }}</span>
        <el-switch
          :model-value="breadcrumbAvailable && prefs.showBreadcrumb"
          :disabled="!breadcrumbAvailable"
          @update:model-value="prefs.showBreadcrumb = $event"
        />
      </div>
      <div class="pref-row" :class="{ 'is-disabled': !breadcrumbAvailable }">
        <span class="pref-row-label">{{ t('pref.labels.breadcrumbHideSingle') }}</span>
        <el-switch v-model="prefs.breadcrumbHideSingle" :disabled="!breadcrumbAvailable" />
      </div>
      <div class="pref-row" :class="{ 'is-disabled': !breadcrumbAvailable }">
        <span class="pref-row-label">{{ t('pref.labels.breadcrumbIcon') }}</span>
        <el-switch v-model="prefs.breadcrumbIcon" :disabled="!breadcrumbAvailable" />
      </div>
      <div class="pref-row" :class="{ 'is-disabled': !breadcrumbAvailable }">
        <span class="pref-row-label">{{ t('pref.labels.breadcrumbStyle') }}</span>
        <div class="pref-row-control">
          <SegmentedControl
            v-model="prefs.breadcrumbStyle"
            :options="breadcrumbStyleOptions"
            :disabled="!breadcrumbAvailable"
          />
        </div>
      </div>
    </section>

    <!-- Tab bar -->
    <section class="pref-section">
      <div class="pref-section-title">{{ t('pref.sections.tabBar') }}</div>
      <div class="pref-row">
        <span class="pref-row-label">{{ t('pref.labels.showTabs') }}</span>
        <el-switch v-model="prefs.showTabs" />
      </div>
      <div class="pref-row">
        <span class="pref-row-label">{{ t('pref.labels.persistTabs') }}</span>
        <el-switch v-model="prefs.persistTabs" />
      </div>
      <div class="pref-row">
        <span class="pref-row-label">
          {{ t('pref.labels.tabHistory') }}
          <el-tooltip :content="t('pref.hints.tabHistory')" placement="top">
            <el-icon class="pref-info"><CircleQuestionMark /></el-icon>
          </el-tooltip>
        </span>
        <el-switch v-model="prefs.tabHistory" />
      </div>
      <div class="pref-row">
        <span class="pref-row-label">
          {{ t('pref.labels.maxTabs') }}
          <el-tooltip :content="t('pref.hints.maxTabs')" placement="top">
            <el-icon class="pref-info"><CircleQuestionMark /></el-icon>
          </el-tooltip>
        </span>
        <div class="pref-row-control">
          <el-input-number v-model="prefs.maxTabs" :min="0" :max="30" size="small" controls-position="right" />
        </div>
      </div>
      <div class="pref-row">
        <span class="pref-row-label">{{ t('pref.labels.tabDragSort') }}</span>
        <el-switch v-model="prefs.tabDragSort" />
      </div>
      <div class="pref-row">
        <span class="pref-row-label">
          {{ t('pref.labels.tabScroll') }}
          <el-tooltip :content="t('pref.hints.tabScroll')" placement="top">
            <el-icon class="pref-info"><CircleQuestionMark /></el-icon>
          </el-tooltip>
        </span>
        <el-switch v-model="prefs.tabScroll" />
      </div>
      <div class="pref-row">
        <span class="pref-row-label">{{ t('pref.labels.tabMiddleClose') }}</span>
        <el-switch v-model="prefs.tabMiddleClose" />
      </div>
      <div class="pref-row">
        <span class="pref-row-label">{{ t('pref.labels.tabIcon') }}</span>
        <el-switch v-model="prefs.tabIcon" />
      </div>
      <div class="pref-row">
        <span class="pref-row-label">{{ t('pref.labels.tabMore') }}</span>
        <el-switch v-model="prefs.tabMore" />
      </div>
      <div class="pref-row">
        <span class="pref-row-label">{{ t('pref.labels.tabMaximize') }}</span>
        <el-switch v-model="prefs.tabMaximize" />
      </div>
      <div class="pref-row">
        <span class="pref-row-label">{{ t('pref.labels.tabStyle') }}</span>
        <el-select v-model="prefs.tabStyle" class="pref-select" size="small">
          <el-option
            v-for="option in TAB_STYLE_OPTIONS"
            :key="option.value"
            :label="t(option.label)"
            :value="option.value"
          />
        </el-select>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { CircleQuestionMark } from 'lucide-vue-next'
import SegmentedControl from './SegmentedControl.vue'
import { LAYOUT_OPTIONS } from './options'
import {
  showBreadcrumbForMode,
  showSidebarForMode,
  SIDEBAR_WIDTH_MAX,
  SIDEBAR_WIDTH_MIN,
  type TabStyle,
} from '@/config/preferences'
import { usePreferencesStore } from '@/stores/preferences'

const { t } = useI18n()
const prefsStore = usePreferencesStore()
const prefs = prefsStore.prefs

const sidebarAvailable = computed(() => showSidebarForMode(prefs.layoutMode))
const breadcrumbAvailable = computed(() => showBreadcrumbForMode(prefs.layoutMode))

const TAB_STYLE_OPTIONS: { value: TabStyle; label: string }[] = [
  { value: 'google', label: 'layout.tabStyles.google' },
  { value: 'plain', label: 'layout.tabStyles.plain' },
  { value: 'card', label: 'layout.tabStyles.card' },
  { value: 'light', label: 'layout.tabStyles.light' },
]

const navStyleOptions = computed(() =>
  [
    { value: 'round', label: 'layout.navStyles.round' },
    { value: 'plain', label: 'layout.navStyles.plain' },
  ].map((option) => ({ value: option.value, label: t(option.label) }))
)

const breadcrumbStyleOptions = computed(() =>
  [
    { value: 'default', label: 'layout.breadcrumbStyles.default' },
    { value: 'background', label: 'layout.breadcrumbStyles.background' },
  ].map((option) => ({ value: option.value, label: t(option.label) }))
)
</script>

<style scoped lang="scss">
.pref-layout-grid.is-two {
  grid-template-columns: repeat(2, 1fr);
}

.width-number {
  width: 136px;
}

.t-block {
  position: absolute;
  border-radius: 2px;
  background: var(--amms-pref-block);
}

.t-accent {
  background: var(--amms-primary);
}

.t-head {
  top: 0;
  left: 0;
  right: 0;
  height: 10%;
}

.t-col-main {
  top: 0;
  bottom: 0;
  left: 0;
  width: 16%;
}

.t-body {
  left: 20%;
  right: 6%;
  top: 18%;
  height: 28%;
}

.t-body-2 {
  top: 52%;
  height: 36%;
}

.t-body-full {
  left: 6%;
  right: 6%;
  top: 18%;
  height: 28%;
}
</style>
