<template>
  <PluginCard
    class="tree-plugin"
    :class="{ 'is-collapsed': collapsed }"
    :collapsible="false"
    no-padding
  >
    <template v-if="!collapsed && title" #title>
      <span class="tree-title">{{ title }}</span>
    </template>

    <div v-if="!collapsed" class="tree-body">
      <div v-if="searchable" class="tree-search">
        <el-input v-model="keyword" :placeholder="placeholder || t('plugin.tree.placeholder')" clearable>
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>
      </div>
      <el-tree
        ref="treeRef"
        :data="data"
        :props="treeProps"
        node-key="id"
        class="tree-el"
        :default-expand-all="defaultExpandAll"
        :expand-on-click-node="false"
        :filter-node-method="filterNode"
        :empty-text="t('plugin.tree.empty')"
        highlight-current
        @node-click="onNodeClick"
      />
      <button
        v-if="collapsible"
        type="button"
        class="tree-handle"
        :title="t('plugin.tree.collapse')"
        :aria-label="t('plugin.tree.collapse')"
        @click="collapsed = true"
      >
        <el-icon><ChevronLeft /></el-icon>
      </button>
    </div>

    <div v-else class="tree-collapsed">
      <button
        type="button"
        class="tree-handle is-expand"
        :title="t('plugin.tree.expand')"
        :aria-label="t('plugin.tree.expand')"
        @click="collapsed = false"
      >
        <el-icon><ChevronRight /></el-icon>
      </button>
    </div>
  </PluginCard>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { ChevronLeft, ChevronRight, Search } from 'lucide-vue-next'
import PluginCard from './PluginCard.vue'
import type { TreeNodeItem } from '../types'

const { t } = useI18n()

withDefaults(
  defineProps<{
    title?: string
    placeholder?: string
    data?: TreeNodeItem[]
    searchable?: boolean
    collapsible?: boolean
    defaultExpandAll?: boolean
  }>(),
  {
    title: '',
    placeholder: '',
    data: () => [],
    searchable: true,
    collapsible: true,
    defaultExpandAll: true,
  },
)

const emit = defineEmits<{
  select: [node: TreeNodeItem | null]
}>()

interface TreeExpose {
  filter: (value: string) => void
  setCurrentKey: (key: string | null) => void
}

const treeProps = { label: 'label', children: 'children' }
const keyword = ref('')
const collapsed = ref(false)
const treeRef = ref<TreeExpose | null>(null)
const selected = ref<TreeNodeItem | null>(null)

watch(keyword, (value) => treeRef.value?.filter(value.trim()))

const filterNode = (value: string, data: Record<string, any>) => {
  if (!value) return true
  return String(data.label ?? '').toLowerCase().includes(value.toLowerCase())
}

const onNodeClick = (node: TreeNodeItem) => {
  selected.value = node
  emit('select', node)
}

defineExpose({
  getSelected: () => selected.value,
  clearSelection: () => {
    selected.value = null
    treeRef.value?.setCurrentKey(null)
    emit('select', null)
  },
})
</script>

<style scoped lang="scss">
.tree-plugin {
  position: relative;

  &.is-collapsed {
    width: 44px;
    min-width: 44px;
    flex: 0 0 44px;
    align-self: stretch;
  }
}

.tree-title {
  overflow: hidden;
  text-overflow: ellipsis;
}

.tree-body {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px;
  min-height: 120px;
}

.tree-search {
  :deep(.el-input__wrapper) {
    background: var(--amms-inset);
  }
}

.tree-el {
  flex: 1;
  background: transparent;
  font-size: 13px;

  :deep(.el-tree-node__content) {
    height: 34px;
    border-radius: var(--amms-radius-sm);
  }

  :deep(.el-tree-node.is-current > .el-tree-node__content) {
    background: color-mix(in srgb, var(--amms-primary) 12%, transparent);
    color: var(--amms-primary);
  }

  :deep(.el-tree-node__expand-icon) {
    color: var(--amms-text-muted);
  }
}

.tree-handle {
  position: absolute;
  top: 50%;
  right: 0;
  transform: translateY(-50%);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 48px;
  padding: 0;
  border: 1px solid var(--amms-border);
  border-right: 0;
  border-radius: 8px 0 0 8px;
  background: var(--amms-pref-panel);
  color: var(--amms-text-secondary);
  cursor: pointer;
  box-shadow: -1px 0 4px rgba(15, 23, 42, 0.06);

  &:hover {
    color: var(--amms-primary);
    border-color: var(--amms-primary);
  }
}

.tree-collapsed {
  position: relative;
  display: flex;
  justify-content: center;
  min-height: 120px;
  padding: 12px 0;

  .tree-handle.is-expand {
    position: static;
    transform: none;
    border-right: 1px solid var(--amms-border);
    border-radius: 8px;
    box-shadow: none;
  }
}
</style>
