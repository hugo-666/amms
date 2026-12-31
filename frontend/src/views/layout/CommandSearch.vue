<template>
  <div v-if="visible" class="command-overlay" @click.self="close">
    <div class="command-panel" role="dialog" aria-modal="true" :aria-label="t('header.searchMenu')">
      <div class="command-input-row">
        <el-icon class="command-input-icon"><Search /></el-icon>
        <input
          ref="inputRef"
          v-model="query"
          class="command-input"
          type="text"
          :placeholder="t('search.placeholder')"
          autocomplete="off"
          @keydown.down.prevent="moveDown"
          @keydown.up.prevent="moveUp"
          @keydown.enter.prevent="selectActive"
          @keydown.esc.prevent="close"
        />
        <el-icon class="command-close" :title="t('search.close')" @click="close"><X /></el-icon>
      </div>

      <div class="command-results">
        <div
          v-for="(entry, index) in results"
          :key="entry.path"
          class="command-item"
          :class="{ active: index === activeIndex }"
          @click="goTo(entry.path)"
          @mouseenter="activeIndex = index"
        >
          <el-icon class="command-item-icon"><component :is="entry.icon" /></el-icon>
          <span class="command-item-title">{{ t(entry.title) }}</span>
          <span v-if="entry.parent" class="command-item-parent">{{ t(entry.parent) }}</span>
        </div>
        <div v-if="!results.length" class="command-empty">{{ t('search.empty') }}</div>
      </div>

      <div class="command-footer">
        <span><kbd>↵</kbd> {{ t('search.select') }}</span>
        <span><kbd>↑</kbd><kbd>↓</kbd> {{ t('search.navigate') }}</span>
        <span><kbd>ESC</kbd> {{ t('search.close') }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { buildSearchEntries, matchEntries } from './utils/search-utils'
import { useVisibleMenuNodes } from '@/composables/use-visible-menu'

const props = defineProps<{ visible: boolean }>()
const emit = defineEmits<{ 'update:visible': [value: boolean] }>()

const router = useRouter()
const { t } = useI18n()
const query = ref('')
const activeIndex = ref(0)
const inputRef = ref<HTMLInputElement | null>(null)

const visibleMenuNodes = useVisibleMenuNodes()
const results = computed(() =>
  matchEntries(buildSearchEntries(visibleMenuNodes.value), query.value, t)
)

watch(query, () => {
  activeIndex.value = 0
})

watch(
  () => props.visible,
  async (visible) => {
    if (visible) {
      query.value = ''
      activeIndex.value = 0
      await nextTick()
      inputRef.value?.focus()
    }
  }
)

const close = () => emit('update:visible', false)
const goTo = (path: string) => {
  emit('update:visible', false)
  router.push(path)
}
const moveDown = () => {
  if (results.value.length) activeIndex.value = (activeIndex.value + 1) % results.value.length
}
const moveUp = () => {
  if (results.value.length) activeIndex.value = (activeIndex.value - 1 + results.value.length) % results.value.length
}
const selectActive = () => {
  const entry = results.value[activeIndex.value]
  if (entry) goTo(entry.path)
}
</script>

<style scoped lang="scss">
.command-overlay {
  position: fixed;
  inset: 0;
  z-index: 2000;
  background: rgba(0, 0, 0, 0.45);
  display: flex;
  justify-content: center;
  align-items: flex-start;
  padding-top: 12vh;
}

.command-panel {
  width: min(560px, 92vw);
  max-height: 72vh;
  display: flex;
  flex-direction: column;
  background: var(--el-bg-color-overlay);
  color: var(--amms-text-main);
  border: 1px solid var(--amms-border);
  border-radius: var(--amms-radius);
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
  overflow: hidden;
}

.command-input-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 16px;
  height: 56px;
  border-bottom: 1px solid var(--amms-border);
  flex-shrink: 0;

  .command-input-icon {
    font-size: 20px;
    color: var(--amms-text-muted);
    flex-shrink: 0;
  }

  .command-input {
    flex: 1;
    min-width: 0;
    height: 100%;
    border: none;
    outline: none;
    background: transparent;
    font-size: 16px;
    color: var(--amms-text-main);

    &::placeholder {
      color: var(--amms-text-muted);
    }
  }

  .command-close {
    font-size: 18px;
    color: var(--amms-text-muted);
    cursor: pointer;
    flex-shrink: 0;
    transition: color 0.2s;

    &:hover {
      color: var(--amms-text-main);
    }
  }
}

.command-results {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 8px;
}

.command-item {
  display: flex;
  align-items: center;
  gap: 12px;
  height: 52px;
  padding: 0 14px;
  border-radius: var(--amms-radius);
  cursor: pointer;
  color: var(--amms-text-main);

  &.active {
    background: var(--amms-primary);
    color: #ffffff;

    .command-item-parent {
      color: rgba(255, 255, 255, 0.8);
    }
  }

  &:not(.active):hover {
    background: var(--amms-inset);
  }

  .command-item-icon {
    font-size: 20px;
    flex-shrink: 0;
  }

  .command-item-title {
    flex: 1;
    font-size: 15px;
  }

  .command-item-parent {
    font-size: 12px;
    color: var(--amms-text-muted);
  }
}

.command-empty {
  padding: 32px 0;
  text-align: center;
  font-size: 14px;
  color: var(--amms-text-muted);
}

.command-footer {
  display: flex;
  align-items: center;
  gap: 18px;
  height: 40px;
  padding: 0 16px;
  border-top: 1px solid var(--amms-border);
  flex-shrink: 0;
  font-size: 12px;
  color: var(--amms-text-secondary);

  kbd {
    display: inline-block;
    min-width: 18px;
    padding: 1px 4px;
    margin-right: 4px;
    font-family: inherit;
    font-size: 11px;
    text-align: center;
    color: var(--amms-text-secondary);
    background: var(--amms-inset);
    border: 1px solid var(--amms-border);
    border-radius: var(--amms-radius-sm);
  }
}
</style>
