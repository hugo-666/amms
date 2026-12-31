<template>
  <PluginCard class="form-plugin">
    <template v-if="title || description || showFillButton" #title>
      <div class="form-heading">
        <span class="form-title">{{ title || t('plugin.form.title') }}</span>
        <span v-if="description" class="form-desc">{{ description }}</span>
      </div>
    </template>
    <template v-if="showFillButton" #actions>
      <el-button size="small" @click="fillPreset">{{ t('plugin.form.fill') }}</el-button>
    </template>

    <el-form
      ref="formRef"
      :model="form"
      :rules="rules"
      label-position="top"
      class="form-body"
      @submit.prevent
    >
      <div class="form-grid" :class="`columns-${clampedColumns}`">
        <el-form-item
          v-for="field in fields"
          :key="field.prop"
          :prop="field.prop"
          :label="field.label"
          :required="field.required"
          class="form-field"
          :class="`span-${clampedSpan(field)}`"
        >
          <el-input
            v-if="field.type === 'input'"
            v-model="form[field.prop]"
            :placeholder="field.placeholder || t('plugin.form.placeholder')"
            :disabled="field.disabled"
            clearable
          />
          <el-input
            v-else-if="field.type === 'textarea'"
            v-model="form[field.prop]"
            type="textarea"
            :rows="field.rows ?? 3"
            :placeholder="field.placeholder || t('plugin.form.placeholder')"
            :disabled="field.disabled"
          />
          <el-input
            v-else-if="field.type === 'password'"
            v-model="form[field.prop]"
            type="password"
            show-password
            :placeholder="field.placeholder || t('plugin.form.passwordPlaceholder')"
            :disabled="field.disabled"
          />
          <div v-else-if="field.type === 'number'" class="number-field">
            <el-input-number
              v-model="form[field.prop]"
              :min="field.min"
              :max="field.max"
              :step="field.step"
              :precision="field.precision"
              :disabled="field.disabled"
              controls-position="right"
              class="number-input"
            />
            <span v-if="field.suffix" class="number-suffix">{{ field.suffix }}</span>
          </div>
          <el-select
            v-else-if="field.type === 'select'"
            v-model="form[field.prop]"
            :placeholder="field.placeholder || t('plugin.form.selectPlaceholder')"
            :disabled="field.disabled"
            clearable
            class="full-width"
          >
            <el-option
              v-for="option in field.options ?? []"
              :key="String(option.value)"
              :label="option.label"
              :value="option.value"
            />
          </el-select>
          <el-radio-group
            v-else-if="field.type === 'radio'"
            v-model="form[field.prop]"
            :disabled="field.disabled"
          >
            <el-radio
              v-for="option in field.options ?? []"
              :key="String(option.value)"
              :value="option.value"
            >
              {{ option.label }}
            </el-radio>
          </el-radio-group>
          <el-checkbox-group
            v-else-if="field.type === 'checkbox'"
            v-model="form[field.prop]"
            :disabled="field.disabled"
          >
            <el-checkbox
              v-for="option in field.options ?? []"
              :key="String(option.value)"
              :value="option.value"
            >
              {{ option.label }}
            </el-checkbox>
          </el-checkbox-group>
          <el-switch
            v-else-if="field.type === 'switch'"
            v-model="form[field.prop]"
            :disabled="field.disabled"
          />
          <el-rate v-else-if="field.type === 'rate'" v-model="form[field.prop]" />
          <el-date-picker
            v-else-if="field.type === 'date'"
            v-model="form[field.prop]"
            type="date"
            value-format="YYYY-MM-DD"
            :placeholder="field.placeholder || t('plugin.form.datePlaceholder')"
            :disabled="field.disabled"
            class="full-width"
          />
          <el-date-picker
            v-else-if="field.type === 'daterange'"
            v-model="form[field.prop]"
            type="daterange"
            value-format="YYYY-MM-DD"
            range-separator="-"
            :start-placeholder="t('plugin.form.startDate')"
            :end-placeholder="t('plugin.form.endDate')"
            :disabled="field.disabled"
            class="full-width"
          />
          <el-time-picker
            v-else-if="field.type === 'time'"
            v-model="form[field.prop]"
            value-format="HH:mm:ss"
            :placeholder="field.placeholder || t('plugin.form.timePlaceholder')"
            :disabled="field.disabled"
            class="full-width"
          />
          <el-tree-select
            v-else-if="field.type === 'treeselect'"
            v-model="form[field.prop]"
            :data="field.treeData ?? []"
            :props="{ label: 'label', children: 'children' }"
            node-key="value"
            check-strictly
            :render-after-expand="false"
            :placeholder="field.placeholder || t('plugin.form.selectPlaceholder')"
            :disabled="field.disabled"
            clearable
            class="full-width"
          />
          <el-upload
            v-else-if="field.type === 'upload'"
            v-model:file-list="form[field.prop]"
            action="#"
            :auto-upload="false"
            :accept="field.accept"
            :limit="field.multiple ? 10 : 1"
            :disabled="field.disabled"
            list-type="picture-card"
            class="upload-field"
          >
            <el-icon><Plus /></el-icon>
          </el-upload>
          <div v-if="field.help" class="field-help">{{ field.help }}</div>
        </el-form-item>
      </div>
    </el-form>

    <template v-if="showActions" #footer>
      <div class="form-footer">
        <el-button @click="onReset">{{ t('plugin.form.reset') }}</el-button>
        <el-button type="primary" @click="onSubmit">{{ t('plugin.form.submit') }}</el-button>
      </div>
    </template>
  </PluginCard>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Plus } from 'lucide-vue-next'
import type { FormInstance, FormItemRule } from 'element-plus'
import PluginCard from './PluginCard.vue'
import type { FormField } from '../types'

const { t } = useI18n()

const props = withDefaults(
  defineProps<{
    title?: string
    description?: string
    fields?: FormField[]
    columns?: number
    preset?: Record<string, unknown>
    showFillButton?: boolean
    showActions?: boolean
  }>(),
  {
    title: '',
    description: '',
    fields: () => [],
    columns: 3,
    preset: () => ({}),
    showFillButton: true,
    showActions: true,
  },
)

const emit = defineEmits<{
  submit: [values: Record<string, unknown>]
  reset: [values: Record<string, unknown>]
  change: [values: Record<string, unknown>]
}>()

const formRef = ref<FormInstance>()
const form = reactive<Record<string, any>>({})

const clampedColumns = computed(() => Math.min(Math.max(props.columns || 1, 1), 4))
const clampedSpan = (field: FormField) => Math.min(Math.max(field.span ?? 1, 1), clampedColumns.value)

const clone = <T>(value: T): T =>
  value === undefined ? value : (JSON.parse(JSON.stringify(value)) as T)

const defaultForType = (field: FormField): unknown => {
  switch (field.type) {
    case 'checkbox':
    case 'daterange':
    case 'upload':
      return []
    case 'switch':
      return false
    case 'rate':
      return 0
    case 'number':
      return undefined
    default:
      return ''
  }
}

const initialValue = (field: FormField): unknown => {
  if (field.defaultValue !== undefined) return clone(field.defaultValue)
  return defaultForType(field)
}

const syncForm = () => {
  const validProps = new Set(props.fields.map((field) => field.prop))
  for (const key of Object.keys(form)) {
    if (!validProps.has(key)) delete form[key]
  }
  for (const field of props.fields) {
    if (!(field.prop in form)) form[field.prop] = initialValue(field)
  }
}

watch(() => props.fields, syncForm, { immediate: true, deep: true })

const serializeValues = (): Record<string, unknown> => {
  const out: Record<string, unknown> = {}
  for (const field of props.fields) {
    const value = form[field.prop]
    if (field.type === 'upload' && Array.isArray(value)) {
      out[field.prop] = value.map((item: { name?: string }) => item?.name ?? String(item))
    } else if (Array.isArray(value)) {
      out[field.prop] = [...value]
    } else {
      out[field.prop] = value
    }
  }
  return out
}

watch(form, () => emit('change', serializeValues()), { deep: true })

const rules = computed<Record<string, FormItemRule[]>>(() => {
  const result: Record<string, FormItemRule[]> = {}
  for (const field of props.fields) {
    if (!field.required) continue
    result[field.prop] = [
      {
        required: true,
        message: t('plugin.form.required', { label: field.label }),
        trigger: ['blur', 'change'],
      },
    ]
  }
  return result
})

const applyValues = (values: Record<string, unknown>, fallbackDefaults: boolean) => {
  for (const field of props.fields) {
    if (fallbackDefaults) {
      form[field.prop] = initialValue(field)
    } else if (values[field.prop] !== undefined) {
      form[field.prop] = clone(values[field.prop])
    }
  }
  formRef.value?.clearValidate()
}

const fillPreset = () => {
  applyValues(props.preset ?? {}, false)
}

const setValues = (values: Record<string, unknown>) => applyValues(values, false)

const resetFields = () => {
  for (const field of props.fields) form[field.prop] = clone(defaultForType(field))
  formRef.value?.clearValidate()
}

const onReset = () => {
  resetFields()
  emit('reset', serializeValues())
}

const onSubmit = async () => {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  emit('submit', serializeValues())
}

defineExpose({
  getValues: serializeValues,
  setValues,
  resetFields,
  validate: () => formRef.value?.validate(),
})
</script>

<style scoped lang="scss">
.form-heading {
  display: flex;
  align-items: baseline;
  gap: 10px;
  min-width: 0;
}

.form-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--amms-text-main);
  white-space: nowrap;
}

.form-desc {
  font-size: 12px;
  font-weight: 400;
  color: var(--amms-text-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
}

.form-grid {
  display: grid;
  gap: 2px 20px;
  grid-template-columns: repeat(3, minmax(0, 1fr));

  &.columns-1 {
    grid-template-columns: minmax(0, 1fr);
  }

  &.columns-2 {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  &.columns-4 {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

.form-field {
  min-width: 0;

  &.span-2 {
    grid-column: span 2;
  }

  &.span-3 {
    grid-column: span 3;
  }

  &.span-4 {
    grid-column: span 4;
  }

  :deep(.el-form-item__label) {
    margin-bottom: 4px;
    font-size: 13px;
    color: var(--amms-text-secondary);
    line-height: 20px;
  }

  :deep(.el-form-item__content) {
    flex-direction: column;
    align-items: stretch;
  }
}

.full-width {
  width: 100%;
}

.number-field {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
}

.number-input {
  flex: 1;
  width: 100%;
}

.number-suffix {
  flex-shrink: 0;
  font-size: 13px;
  color: var(--amms-text-secondary);
}

.upload-field {
  :deep(.el-upload--picture-card),
  :deep(.el-upload-list__item) {
    width: 88px;
    height: 88px;
  }
}

.field-help {
  margin-top: 4px;
  font-size: 12px;
  line-height: 1.4;
  color: var(--amms-text-secondary);
}

.form-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

@media (max-width: 960px) {
  .form-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;

    .span-3,
    .span-4 {
      grid-column: span 2;
    }
  }
}

@media (max-width: 640px) {
  .form-grid {
    grid-template-columns: minmax(0, 1fr) !important;

    .span-2,
    .span-3,
    .span-4 {
      grid-column: span 1;
    }
  }
}
</style>
