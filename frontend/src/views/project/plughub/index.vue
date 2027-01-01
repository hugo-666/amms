<template>
  <div class="hub-page">
    <section class="hub-header">
      <div class="hub-heading">
        <span class="hub-icon"><el-icon><Plug /></el-icon></span>
        <div>
          <h2 class="hub-title">{{ t('plugin.hub.title') }}</h2>
          <p class="hub-subtitle">{{ t('plugin.hub.subtitle') }}</p>
        </div>
      </div>
      <el-tag type="primary" effect="plain" round>
        {{ t('plugin.hub.count', { count: plugins.length }) }}
      </el-tag>
    </section>

    <div class="plugin-picks">
      <button
        v-for="plugin in plugins"
        :key="plugin.key"
        type="button"
        class="plugin-pick"
        :class="{ active: activeKey === plugin.key }"
        @click="activeKey = plugin.key"
      >
        <div class="pick-top">
          <span class="pick-icon"><el-icon><component :is="plugin.icon" /></el-icon></span>
          <span class="pick-name">{{ t(plugin.name) }}</span>
          <span class="pick-cat">{{ t(`plugin.categories.${plugin.category}`) }}</span>
        </div>
        <p class="pick-desc">{{ t(plugin.description) }}</p>
      </button>
    </div>

    <section class="hub-preview">
      <div class="preview-head">
        <span class="preview-title">
          {{ t('plugin.hub.preview') }} · {{ t(activePlugin.name) }}
        </span>
        <span class="preview-tip">{{ t('plugin.hub.tip') }}</span>
      </div>

      <div class="preview-stage" :class="`stage-${activeKey}`">
        <template v-if="activeKey === 'search'">
          <SearchPlugin
            v-model="searchModel"
            :fields="searchFields"
            @search="onSearch"
            @reset="onSearchReset"
          />
        </template>

        <TableBuilder
          v-else-if="activeKey === 'table'"
          :rows="allRows"
          :search-fields="searchFields"
          :base-columns="builderBaseColumns"
        />

        <TreeTablePlugin
          v-else-if="activeKey === 'treeTable'"
          :columns="treeTableColumns"
          :data="treeTableData"
          @add="onTreeAdd"
          @add-child="onTreeAddChild"
          @edit="onTreeEdit"
          @remove="onTreeRemove"
          @refresh="onTreeRefresh"
        />

        <FlowPlugin
          v-else-if="activeKey === 'flow'"
          v-model:opinion="flowOpinion"
          :process-name="t('plugin.demo.flow.processName')"
          :business-title="t('plugin.demo.flow.businessTitle')"
          :current-node="t('plugin.demo.flow.currentNode')"
          @approve="onApprove"
          @transfer="onTransfer"
          @detail="onDetail"
        />

        <FormPlugin
          v-else-if="activeKey === 'form'"
          :title="t('plugin.demo.form.title')"
          :description="t('plugin.demo.form.desc')"
          :fields="formFields"
          :preset="formPreset"
          @submit="onFormSubmit"
          @reset="onFormReset"
        />

        <div v-else class="tree-stage">
          <TreePlugin
            :title="t('plugin.demo.tree.title')"
            :placeholder="t('plugin.demo.tree.placeholder')"
            :data="treeData"
            @select="onTreeSelect"
          />
        </div>
      </div>
    </section>

    <section class="hub-settings">
      <div class="settings-head">
        <span class="settings-title">{{ t('plugin.hub.settingsTitle') }}</span>
        <div class="settings-meta">
          <span>{{ t('plugin.hub.version') }} {{ activePlugin.version }}</span>
          <span>{{ t('plugin.hub.span') }} {{ activePlugin.span }}/12</span>
          <span>{{ t('plugin.hub.category') }} {{ t(`plugin.categories.${activePlugin.category}`) }}</span>
        </div>
      </div>
      <div class="settings-list">
        <div v-for="setting in activePlugin.settings" :key="setting.key" class="setting-item">
          <span class="setting-label">{{ t(setting.label) }}</span>
          <code class="setting-key">{{ setting.key }}</code>
          <el-tag size="small" type="info">{{ setting.type }}</el-tag>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { ElMessage } from 'element-plus'
import { Plug } from 'lucide-vue-next'
import {
  FlowPlugin,
  FormPlugin,
  SearchPlugin,
  TreePlugin,
  TreeTablePlugin,
  listPlugins,
} from '@/plugins'
import TableBuilder from '@/plugins/components/TableBuilder.vue'
import type {
  FormField,
  PluginKey,
  SearchField,
  TreeNodeItem,
  TreeRowItem,
  TreeTableColumn,
} from '@/plugins'
import type { BuilderColumn } from '@/plugins/utils/table-builder'

const { t } = useI18n()

const plugins = listPlugins()
const activeKey = ref<PluginKey>('table')
const activePlugin = computed(
  () => plugins.find((plugin) => plugin.key === activeKey.value) ?? plugins[0],
)

// ── Demo data: search ──────────────────────────────────────────────────────
const searchModel = ref<Record<string, unknown>>({})

const searchFields = computed<SearchField[]>(() => [
  {
    prop: 'category',
    label: t('plugin.demo.search.category'),
    type: 'select',
    placeholder: t('plugin.demo.search.phSelect'),
    options: [
      { label: t('plugin.demo.search.optElectronics'), value: 'Electronics' },
      { label: t('plugin.demo.search.optClothing'), value: 'Clothing' },
      { label: t('plugin.demo.search.optBooks'), value: 'Books' },
      { label: t('plugin.demo.search.optHome'), value: 'Home' },
    ],
  },
  {
    prop: 'productName',
    label: t('plugin.demo.search.productName'),
    placeholder: t('plugin.demo.search.phProduct'),
  },
  {
    prop: 'color',
    label: t('plugin.demo.search.color'),
    type: 'select',
    placeholder: t('plugin.demo.search.phSelect'),
    options: [
      { label: t('plugin.demo.search.colorPlum'), value: 'plum' },
      { label: t('plugin.demo.search.colorSalmon'), value: 'salmon' },
      { label: t('plugin.demo.search.colorIndigo'), value: 'indigo' },
      { label: t('plugin.demo.search.colorOrchid'), value: 'orchid' },
      { label: t('plugin.demo.search.colorBlue'), value: 'sky blue' },
    ],
  },
])

const appliedFilters = ref<Record<string, unknown>>({})

const onSearch = (values: Record<string, unknown>) => {
  appliedFilters.value = { ...values }
  const count = Object.values(values).filter((value) => value !== '' && value !== null && value !== undefined).length
  ElMessage.success(t('plugin.hub.searchTriggered', { count }))
}

const onSearchReset = () => {
  appliedFilters.value = {}
  ElMessage.info(t('plugin.hub.searchReset'))
}

// ── Demo data: table ───────────────────────────────────────────────────────
const CATEGORIES = ['Shoes', 'Music', 'Automotive', 'Books', 'Kids', 'Games', 'Tools', 'Garden', 'Clothing']
const COLORS = ['plum', 'salmon', 'indigo', 'white', 'orchid', 'blue', 'magenta', 'gold', 'sky blue']
const NAMES = ['Shoes', 'Music', 'Automotive', 'Books', 'Kids', 'Games', 'Tools', 'Garden', 'Clothing']
const PRODUCTS = [
  'Modern Marble Chips',
  'Ergonomic Silk Chips',
  'Electronic Silk Salad',
  'Unbranded Plastic Towels',
  'Sleek Wooden Soap',
  'Oriental Steel Ball',
  'Elegant Bamboo Bacon',
  'Intelligent Wooden Cheese',
  'Rustic Ceramic Hat',
  'Bespoke Marble Cheese',
  'Incredible Silk Chair',
  'Small Gold Keyboard',
]

const pad = (value: number, length = 2) => String(value).padStart(length, '0')

const allRows = ref(
  Array.from({ length: 100 }, (_, index) => {
    const day = (index * 7) % 28 + 1
    const month = (index * 3) % 12 + 1
    const hour = (index * 5) % 24
    const minute = (index * 11) % 60
    const second = (index * 13) % 60
    return {
      id: index + 1,
      name: NAMES[index % NAMES.length],
      category: CATEGORIES[index % CATEGORIES.length],
      color: COLORS[index % COLORS.length],
      product: PRODUCTS[index % PRODUCTS.length],
      price: Number((100 + ((index * 37) % 900) + ((index * 17) % 100) / 100).toFixed(2)),
      date: `2025-${pad(month)}-${pad(day)} ${pad(hour)}:${pad(minute)}:${pad(second)}`,
    }
  }),
)

const categoryOptions = searchFields.value[0].options ?? []
const colorOptions = searchFields.value[2].options ?? []

const builderBaseColumns = computed<BuilderColumn[]>(() => [
  {
    prop: 'name', label: t('plugin.demo.table.colName'), minWidth: 130,
    visible: true, sortable: true, editable: true, editType: 'input', ellipsis: true,
  },
  {
    prop: 'category', label: t('plugin.demo.table.colCategory'), minWidth: 120,
    visible: true, sortable: true, filterable: true, editable: true,
    editType: 'select', options: categoryOptions,
  },
  {
    prop: 'color', label: t('plugin.demo.table.colColor'), minWidth: 110,
    visible: true, filterable: true, editable: true,
    editType: 'select', options: colorOptions,
  },
  {
    prop: 'product', label: t('plugin.demo.table.colProduct'), minWidth: 200,
    visible: true, editable: true, editType: 'input', ellipsis: true,
  },
  {
    prop: 'price', label: t('plugin.demo.table.colPrice'), minWidth: 110, align: 'right',
    visible: true, sortable: true, editable: true, editType: 'number',
  },
  {
    prop: 'date', label: t('plugin.demo.table.colDate'), minWidth: 170,
    visible: true, sortable: true, filterable: true,
  },
])

// ── Demo data: tree table ──────────────────────────────────────────────────
const TREE_TABLE_I18N = 'plugin.demo.treeTable'

const treeTableColumns = computed<TreeTableColumn[]>(() => [
  { prop: 'title', label: t(`${TREE_TABLE_I18N}.colTitle`), minWidth: 220, titleCell: true },
  { prop: 'type', label: t(`${TREE_TABLE_I18N}.colType`), minWidth: 90, align: 'center', tag: true },
  { prop: 'permission', label: t(`${TREE_TABLE_I18N}.colPermission`), minWidth: 180 },
  { prop: 'route', label: t(`${TREE_TABLE_I18N}.colRoute`), minWidth: 160 },
  { prop: 'component', label: t(`${TREE_TABLE_I18N}.colComponent`), minWidth: 220, ellipsis: true },
  { prop: 'status', label: t(`${TREE_TABLE_I18N}.colStatus`), minWidth: 100, align: 'center', tag: true },
])

const treeTableData = computed<TreeRowItem[]>(() => {
  const d = TREE_TABLE_I18N
  const enabled = t(`${d}.enabled`)
  const disabled = t(`${d}.disabled`)
  return [
    {
      id: 1,
      title: t(`${d}.workbench`), icon: 'LayoutDashboard',
      type: t(`${d}.menuType`), route: '/workspace', status: enabled,
    },
    {
      id: 2,
      title: t(`${d}.system`), icon: 'Settings', badge: t(`${d}.badge`),
      type: t(`${d}.directoryType`), route: '/system', status: enabled,
      children: [
        {
          id: 21,
          title: t(`${d}.menu`), icon: 'ListTree',
          type: t(`${d}.menuType`), permission: 'System:Menu:List',
          route: '/system/menu', component: '/system/menu/list', status: enabled,
        },
        {
          id: 22,
          title: t(`${d}.dept`), icon: 'Building2',
          type: t(`${d}.menuType`), permission: 'System:Dept:List',
          route: '/system/dept', component: '/system/dept/list', status: enabled,
          children: [
            { id: 221, title: t(`${d}.create`), icon: 'FileCheck', type: t(`${d}.buttonType`), permission: 'System:Dept:Create', status: enabled },
            { id: 222, title: t(`${d}.edit`), icon: 'FileCheck', type: t(`${d}.buttonType`), permission: 'System:Dept:Edit', status: enabled },
            { id: 223, title: t(`${d}.delete`), icon: 'FileCheck', type: t(`${d}.buttonType`), permission: 'System:Dept:Delete', status: enabled },
          ],
        },
      ],
    },
    {
      id: 3,
      title: t(`${d}.project`), icon: 'Package',
      type: t(`${d}.directoryType`), route: '/vben-admin', status: enabled,
      children: [
        { id: 31, title: t(`${d}.document`), icon: 'FileText', type: t(`${d}.inlineType`), route: '/vben-admin/document', component: 'https://doc.vben.pro', status: enabled },
        { id: 32, title: t(`${d}.github`), icon: 'Link', type: t(`${d}.externalType`), route: '/vben-admin/github', component: 'https://github.com/vbenjs/vue-vben-admin', status: enabled },
        { id: 33, title: t(`${d}.version`), icon: 'Layers', type: t(`${d}.externalType`), route: '/vben-admin/antdv', component: 'https://ant.vben.pro', status: disabled },
      ],
    },
    {
      id: 4,
      title: t(`${d}.about`), icon: 'CircleQuestionMark',
      type: t(`${d}.menuType`), route: '/about', component: '_core/about/index', status: enabled,
    },
  ]
})

const onTreeAdd = () => ElMessage.info(t('plugin.hub.addRow', { label: t('plugin.demo.treeTable.project') }))
const onTreeAddChild = (row: TreeRowItem) => ElMessage.info(t('plugin.hub.addRow', { label: row.title }))
const onTreeEdit = (row: TreeRowItem) => ElMessage.info(t('plugin.hub.editRow', { label: row.title }))
const onTreeRemove = (row: TreeRowItem) => ElMessage.info(t('plugin.hub.deleteRow', { label: row.title }))
const onTreeRefresh = () => ElMessage.success(t('plugin.hub.refreshed'))

// ── Demo data: flow ────────────────────────────────────────────────────────
const flowOpinion = ref('')

const onApprove = () => ElMessage.success(t('plugin.hub.approved'))
const onTransfer = () => ElMessage.success(t('plugin.hub.transferred'))
const onDetail = () => ElMessage.info(t('plugin.hub.detailOpened'))

// ── Demo data: form ────────────────────────────────────────────────────────
const deptOptions = computed(() => [
  {
    label: t('plugin.demo.tree.root'),
    value: 'root',
    children: [
      {
        label: t('plugin.demo.tree.rd'),
        value: 'rd',
        children: [
          { label: t('plugin.demo.tree.fe'), value: 'rd-fe' },
          { label: t('plugin.demo.tree.be'), value: 'rd-be' },
        ],
      },
      { label: t('plugin.demo.tree.qa'), value: 'qa' },
      { label: t('plugin.demo.tree.ops'), value: 'ops' },
    ],
  },
])

const commonOptions = computed(() => [
  { label: t('plugin.demo.form.optA'), value: '1' },
  { label: t('plugin.demo.form.optB'), value: '2' },
])

const formFields = computed<FormField[]>(() => [
  {
    prop: 'username',
    label: t('plugin.demo.form.fUsername'),
    type: 'input',
    required: true,
    placeholder: t('plugin.demo.form.phUsername'),
  },
  {
    prop: 'nickname',
    label: t('plugin.demo.form.fNickname'),
    type: 'input',
    help: t('plugin.demo.form.helpNickname'),
  },
  {
    prop: 'apiSelect',
    label: t('plugin.demo.form.fApiSelect'),
    type: 'select',
    options: [
      { label: 'Dashboard', value: 'Dashboard' },
      { label: 'Monitor', value: 'Monitor' },
      { label: 'Workbench', value: 'Workbench' },
    ],
  },
  {
    prop: 'remoteSearch',
    label: t('plugin.demo.form.fRemoteSearch'),
    type: 'select',
    options: commonOptions.value,
  },
  { prop: 'treeSelect', label: t('plugin.demo.form.fTreeSelect'), type: 'treeselect', treeData: deptOptions.value },
  { prop: 'password', label: t('plugin.demo.form.fPassword'), type: 'password' },
  {
    prop: 'amount',
    label: t('plugin.demo.form.fAmount'),
    type: 'number',
    suffix: '¥',
    min: 0,
    precision: 2,
    step: 100,
  },
  { prop: 'custom', label: t('plugin.demo.form.fCustom'), type: 'select', options: commonOptions.value },
  { prop: 'radio', label: t('plugin.demo.form.fRadio'), type: 'radio', options: commonOptions.value },
  { prop: 'checkbox', label: t('plugin.demo.form.fCheckbox'), type: 'checkbox', options: commonOptions.value },
  { prop: 'enabled', label: t('plugin.demo.form.fSwitch'), type: 'switch' },
  { prop: 'score', label: t('plugin.demo.form.fRate'), type: 'rate' },
  { prop: 'date', label: t('plugin.demo.form.fDate'), type: 'date' },
  { prop: 'range', label: t('plugin.demo.form.fRange'), type: 'daterange', span: 2 },
  { prop: 'time', label: t('plugin.demo.form.fTime'), type: 'time' },
  { prop: 'dept', label: t('plugin.demo.form.fDept'), type: 'treeselect', treeData: deptOptions.value },
  {
    prop: 'files',
    label: t('plugin.demo.form.fUpload'),
    type: 'upload',
    accept: 'image/*',
    help: t('plugin.demo.form.helpUpload'),
  },
])

const formPreset = computed<Record<string, unknown>>(() => ({
  username: 'hugo.li',
  nickname: 'Hugo',
  apiSelect: 'Dashboard',
  remoteSearch: '1',
  treeSelect: 'rd-fe',
  password: 'P@ssw0rd!',
  amount: 1280.5,
  custom: '2',
  radio: '1',
  checkbox: ['1', '2'],
  enabled: true,
  score: 4,
  date: '2026-12-31',
  range: ['2026-12-01', '2026-12-31'],
  time: '09:30:00',
  dept: 'qa',
}))

const onFormSubmit = (values: Record<string, unknown>) => {
  ElMessage.success(t('plugin.hub.formSubmitted', { count: Object.keys(values).length }))
}

const onFormReset = () => ElMessage.info(t('plugin.hub.formReset'))

// ── Demo data: tree ────────────────────────────────────────────────────────
const treeData = computed<TreeNodeItem[]>(() => [
  {
    id: 'root',
    label: t('plugin.demo.tree.root'),
    children: [
      {
        id: 'rd',
        label: t('plugin.demo.tree.rd'),
        children: [
          { id: 'rd-fe', label: t('plugin.demo.tree.fe') },
          { id: 'rd-be', label: t('plugin.demo.tree.be') },
        ],
      },
      { id: 'qa', label: t('plugin.demo.tree.qa') },
      { id: 'ops', label: t('plugin.demo.tree.ops') },
    ],
  },
])

const onTreeSelect = (node: TreeNodeItem | null) => {
  if (node) ElMessage.info(t('plugin.hub.nodeSelected', { label: node.label }))
}
</script>

<style scoped lang="scss">
.hub-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-height: 100%;
}

.hub-header,
.hub-settings {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 18px 20px;
  background: var(--amms-pref-panel);
  border: 1px solid var(--amms-wb-card-border);
  border-radius: var(--amms-radius);
}

.hub-heading {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.hub-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  flex-shrink: 0;
  border-radius: var(--amms-radius);
  background: color-mix(in srgb, var(--amms-primary) 12%, transparent);
  color: var(--amms-primary);
  font-size: 20px;
}

.hub-title {
  font-size: 18px;
  font-weight: 600;
  color: var(--amms-text-main);
}

.hub-subtitle {
  margin-top: 4px;
  font-size: 13px;
  color: var(--amms-text-secondary);
}

.plugin-picks {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
  gap: 12px;
}

.plugin-pick {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 14px;
  text-align: left;
  background: var(--amms-pref-panel);
  border: 1px solid var(--amms-wb-card-border);
  border-radius: var(--amms-radius);
  cursor: pointer;
  transition: border-color 0.18s ease, box-shadow 0.18s ease, background-color 0.18s ease;

  &:hover {
    border-color: color-mix(in srgb, var(--amms-primary) 45%, var(--amms-border));
  }

  &.active {
    border-color: var(--amms-primary);
    background: color-mix(in srgb, var(--amms-primary) 6%, var(--amms-pref-panel));
    box-shadow: 0 0 0 2px color-mix(in srgb, var(--amms-primary) 14%, transparent);
  }
}

.pick-top {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.pick-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  flex-shrink: 0;
  border-radius: var(--amms-radius-sm);
  background: color-mix(in srgb, var(--amms-primary) 12%, transparent);
  color: var(--amms-primary);
  font-size: 16px;
}

.pick-name {
  font-size: 14px;
  font-weight: 600;
  color: var(--amms-text-main);
  white-space: nowrap;
}

.pick-cat {
  margin-left: auto;
  font-size: 11px;
  color: var(--amms-text-muted);
  white-space: nowrap;
}

.pick-desc {
  font-size: 12px;
  line-height: 1.5;
  color: var(--amms-text-secondary);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.hub-preview {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.preview-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  padding: 0 2px;
}

.preview-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--amms-text-main);
}

.preview-tip {
  font-size: 12px;
  color: var(--amms-text-muted);
}

.preview-stage {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
}

.tree-stage {
  display: flex;
  align-items: stretch;
  max-width: 340px;
}

.hub-settings {
  flex-direction: column;
  align-items: stretch;
  gap: 12px;
}

.settings-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.settings-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--amms-text-main);
}

.settings-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 14px;
  font-size: 12px;
  color: var(--amms-text-secondary);
}

.settings-list {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 8px 16px;
}

.setting-item {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  padding: 8px 10px;
  border-radius: var(--amms-radius-sm);
  background: var(--amms-inset);
}

.setting-label {
  font-size: 13px;
  color: var(--amms-text-main);
  white-space: nowrap;
}

.setting-key {
  flex: 1;
  min-width: 0;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12px;
  color: var(--amms-text-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
