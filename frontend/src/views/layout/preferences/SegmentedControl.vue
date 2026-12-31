<template>
  <div class="seg-control" :class="{ multiple, 'is-disabled': disabled }">
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      class="seg-item"
      :class="{ active: isActive(option.value) }"
      @click="toggle(option.value)"
    >
      <el-icon v-if="multiple && isActive(option.value)" class="seg-check"><Check /></el-icon>
      {{ option.label }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { Check } from 'lucide-vue-next'

export interface SegmentedOption {
  value: string
  label: string
}

const props = withDefaults(
  defineProps<{
    options: SegmentedOption[]
    modelValue: string | string[]
    multiple?: boolean
    disabled?: boolean
  }>(),
  { multiple: false, disabled: false }
)
const emit = defineEmits<{ 'update:modelValue': [value: string | string[]] }>()

const isActive = (value: string) =>
  props.multiple
    ? (props.modelValue as string[]).includes(value)
    : props.modelValue === value

const toggle = (value: string) => {
  if (props.disabled) return
  if (props.multiple) {
    const current = [...(props.modelValue as string[])]
    const index = current.indexOf(value)
    if (index >= 0) current.splice(index, 1)
    else current.push(value)
    emit('update:modelValue', current)
    return
  }
  emit('update:modelValue', value)
}
</script>

<style scoped lang="scss">
.seg-control {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.seg-item {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 28px;
  padding: 0 12px;
  border: 1px solid var(--amms-border);
  border-radius: 6px;
  background: var(--amms-pref-panel);
  color: var(--amms-text-secondary);
  font-size: 12px;
  line-height: 1;
  cursor: pointer;
  transition: all 0.2s;

  .seg-check {
    font-size: 13px;
  }

  &:hover {
    color: var(--amms-primary);
    border-color: var(--amms-primary);
  }

  &.active {
    background: var(--amms-primary);
    border-color: var(--amms-primary);
    color: #ffffff;
  }
}

.seg-control.is-disabled {
  opacity: 0.45;

  .seg-item {
    cursor: not-allowed;

    &:hover {
      color: var(--amms-text-secondary);
      border-color: var(--amms-border);
    }

    &.active:hover {
      color: #ffffff;
      border-color: var(--amms-primary);
    }
  }
}
</style>
