<template>
  <PluginCard class="flow-plugin" :fullscreen="fullscreen">
    <template #title>
      <el-icon class="flow-title-icon"><Workflow /></el-icon>
      <span>{{ title || t('plugin.flow.title') }}</span>
    </template>
    <template #actions>
      <template v-if="showActions">
        <el-button type="primary" size="small" :icon="Check" @click="emit('approve', opinionText)">
          {{ t('plugin.flow.approve') }}
        </el-button>
        <el-button size="small" :icon="Send" @click="emit('transfer', opinionText)">
          {{ t('plugin.flow.transfer') }}
        </el-button>
        <el-button size="small" :icon="Eye" @click="emit('detail')">
          {{ t('plugin.flow.detail') }}
        </el-button>
      </template>
      <button
        v-if="collapsible"
        type="button"
        class="flow-tool-btn"
        :title="collapsed ? t('plugin.flow.expand') : t('plugin.flow.collapse')"
        :aria-label="collapsed ? t('plugin.flow.expand') : t('plugin.flow.collapse')"
        @click="collapsed = !collapsed"
      >
        <el-icon><ChevronDown v-if="collapsed" /><ChevronUp v-else /></el-icon>
      </button>
      <button
        type="button"
        class="flow-tool-btn"
        :title="fullscreen ? t('plugin.flow.exitFullscreen') : t('plugin.flow.fullscreen')"
        :aria-label="fullscreen ? t('plugin.flow.exitFullscreen') : t('plugin.flow.fullscreen')"
        @click="fullscreen = !fullscreen"
      >
        <el-icon><Minimize2 v-if="fullscreen" /><Maximize2 v-else /></el-icon>
      </button>
    </template>

    <div v-show="!collapsed" class="flow-body">
      <div class="flow-grid">
        <div class="flow-item">
          <span class="flow-label">{{ t('plugin.flow.processName') }}</span>
          <span class="flow-value">{{ processName || '-' }}</span>
        </div>
        <div class="flow-item">
          <span class="flow-label">{{ t('plugin.flow.businessTitle') }}</span>
          <span class="flow-value">{{ businessTitle || '-' }}</span>
        </div>
        <div class="flow-item">
          <span class="flow-label">{{ t('plugin.flow.currentNode') }}</span>
          <span class="flow-value">{{ currentNode || '-' }}</span>
        </div>
        <div class="flow-item flow-opinion">
          <span class="flow-label">{{ t('plugin.flow.opinion') }}</span>
          <el-input
            v-model="opinionText"
            type="textarea"
            :rows="2"
            resize="none"
            :placeholder="t('plugin.flow.opinionPlaceholder')"
          />
        </div>
      </div>
    </div>
  </PluginCard>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  Check,
  ChevronDown,
  ChevronUp,
  Eye,
  Maximize2,
  Minimize2,
  Send,
  Workflow,
} from 'lucide-vue-next'
import PluginCard from './PluginCard.vue'

const { t } = useI18n()

const props = withDefaults(
  defineProps<{
    title?: string
    processName?: string
    businessTitle?: string
    currentNode?: string
    opinion?: string
    collapsible?: boolean
    showActions?: boolean
    defaultCollapsed?: boolean
  }>(),
  {
    title: '',
    processName: '',
    businessTitle: '',
    currentNode: '',
    opinion: '',
    collapsible: true,
    showActions: true,
    defaultCollapsed: false,
  },
)

const emit = defineEmits<{
  approve: [opinion: string]
  transfer: [opinion: string]
  detail: []
  'update:opinion': [opinion: string]
}>()

const collapsed = ref(props.defaultCollapsed)
const fullscreen = ref(false)

const opinionText = computed({
  get: () => props.opinion,
  set: (value: string) => emit('update:opinion', value),
})

const onKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && fullscreen.value) fullscreen.value = false
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<style scoped lang="scss">
.flow-title-icon {
  color: var(--amms-primary);
}

.flow-tool-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 1px solid var(--amms-border);
  border-radius: 50%;
  background: transparent;
  color: var(--amms-text-secondary);
  cursor: pointer;
  transition: color 0.18s ease, border-color 0.18s ease;

  &:hover {
    color: var(--amms-primary);
    border-color: var(--amms-primary);
  }
}

.flow-body {
  overflow: auto;
}

.flow-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 4px 32px;
}

.flow-item {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 8px 0;
  min-width: 0;
  border-bottom: 1px dashed var(--amms-wb-divider);
}

.flow-label {
  flex: 0 0 76px;
  font-size: 13px;
  line-height: 22px;
  color: var(--amms-text-secondary);
  text-align: right;
  white-space: nowrap;
}

.flow-value {
  flex: 1;
  min-width: 0;
  font-size: 13px;
  line-height: 22px;
  color: var(--amms-text-main);
  word-break: break-word;
}

.flow-opinion {
  align-items: flex-start;

  :deep(.el-textarea) {
    flex: 1;
  }
}

@media (max-width: 820px) {
  .flow-grid {
    grid-template-columns: 1fr;
  }
}
</style>
