<template>
  <PluginCard class="search-plugin">
    <div class="search-fields">
      <div v-for="field in visibleFields" :key="field.prop" class="search-field">
        <label class="search-label">{{ field.label }}</label>
        <div class="search-control">
          <el-input
            v-if="!field.type || field.type === 'input'"
            v-model="model[field.prop]"
            :placeholder="field.placeholder || t('plugin.search.placeholder')"
            clearable
            @keyup.enter="onSearch"
          />
          <el-select
            v-else-if="field.type === 'select'"
            v-model="model[field.prop]"
            :placeholder="field.placeholder || t('plugin.search.selectPlaceholder')"
            clearable
          >
            <el-option
              v-for="option in field.options ?? []"
              :key="String(option.value)"
              :label="option.label"
              :value="option.value"
            />
          </el-select>
          <el-date-picker
            v-else-if="field.type === 'date'"
            v-model="model[field.prop]"
            type="date"
            value-format="YYYY-MM-DD"
            :placeholder="field.placeholder || t('plugin.search.datePlaceholder')"
          />
          <el-date-picker
            v-else
            v-model="model[field.prop]"
            type="daterange"
            value-format="YYYY-MM-DD"
            range-separator="-"
            :start-placeholder="t('plugin.search.startDate')"
            :end-placeholder="t('plugin.search.endDate')"
          />
        </div>
      </div>
    </div>

    <div class="search-actions">
      <el-button @click="onReset">{{ t('plugin.search.reset') }}</el-button>
      <el-button type="primary" :loading="loading" @click="onSearch">
        {{ t('plugin.search.search') }}
      </el-button>
      <button
        v-if="canCollapse"
        type="button"
        class="search-toggle"
        @click="expanded = !expanded"
      >
        {{ expanded ? t('plugin.search.collapse') : t('plugin.search.expand') }}
        <el-icon><ChevronUp v-if="expanded" /><ChevronDown v-else /></el-icon>
      </button>
    </div>
  </PluginCard>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { ChevronDown, ChevronUp } from 'lucide-vue-next'
import PluginCard from './PluginCard.vue'
import type { SearchField } from '../types'

const { t } = useI18n()

const props = withDefaults(
  defineProps<{
    fields?: SearchField[]
    modelValue?: Record<string, unknown>
    collapsible?: boolean
    maxVisible?: number
    loading?: boolean
  }>(),
  {
    fields: () => [],
    modelValue: () => ({}),
    collapsible: true,
    maxVisible: 3,
    loading: false,
  },
)

const emit = defineEmits<{
  'update:modelValue': [values: Record<string, unknown>]
  search: [values: Record<string, unknown>]
  reset: [values: Record<string, unknown>]
}>()

const emptyValue = (field: SearchField): unknown =>
  field.type === 'daterange' ? null : field.type === 'date' ? '' : ''

const buildModel = (): Record<string, any> => {
  const next: Record<string, any> = {}
  for (const field of props.fields) {
    next[field.prop] = props.modelValue?.[field.prop] ?? emptyValue(field)
  }
  return next
}

const model = reactive<Record<string, any>>(buildModel())
const expanded = ref(false)

watch(
  () => props.fields,
  () => {
    for (const field of props.fields) {
      if (!(field.prop in model)) model[field.prop] = props.modelValue?.[field.prop] ?? emptyValue(field)
    }
  },
)

watch(
  () => props.modelValue,
  (next) => {
    if (!next) return
    for (const field of props.fields) {
      if (next[field.prop] !== undefined) model[field.prop] = next[field.prop]
    }
  },
)

watch(
  model,
  () => emit('update:modelValue', { ...model }),
  { deep: true },
)

const canCollapse = computed(() => props.collapsible && props.fields.length > props.maxVisible)
const visibleFields = computed(() =>
  canCollapse.value && !expanded.value ? props.fields.slice(0, props.maxVisible) : props.fields,
)

const onSearch = () => emit('search', { ...model })

const onReset = () => {
  for (const field of props.fields) model[field.prop] = emptyValue(field)
  emit('update:modelValue', { ...model })
  emit('reset', { ...model })
}
</script>

<style scoped lang="scss">
.search-fields {
  display: flex;
  flex-wrap: wrap;
  gap: 14px 24px;
}

.search-field {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 1 1 300px;
  min-width: 240px;
  max-width: 440px;
}

.search-label {
  flex-shrink: 0;
  font-size: 13px;
  color: var(--amms-text-secondary);
  white-space: nowrap;
}

.search-control {
  flex: 1;
  min-width: 0;

  :deep(.el-select),
  :deep(.el-date-editor) {
    width: 100%;
  }
}

.search-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 14px;
}

.search-toggle {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  border: 0;
  background: transparent;
  padding: 0 2px;
  font-size: 13px;
  color: var(--amms-primary);
  cursor: pointer;

  &:hover {
    color: var(--amms-primary-hover);
  }
}
</style>
