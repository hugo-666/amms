// Built-in plugin registry: metadata + lazy components + default props + settings schema.
// Page settings will read `listPlugins()` to offer plugins and save `PluginInstance[]` layouts.
import { defineAsyncComponent, type Component } from 'vue'
import type { PluginDefinition, PluginKey } from './types'

const lazy = (loader: () => Promise<{ default: Component }>) => defineAsyncComponent(loader)

const PLUGINS: PluginDefinition[] = [
  {
    key: 'search',
    name: 'plugin.names.search',
    description: 'plugin.descriptions.search',
    icon: 'Search',
    category: 'query',
    span: 12,
    version: '1.0.0',
    component: lazy(() => import('./components/SearchPlugin.vue')),
    defaultProps: {
      fields: [],
      collapsible: true,
      maxVisible: 3,
      loading: false,
    },
    settings: [
      { key: 'fields', label: 'plugin.settings.fields', type: 'json' },
      { key: 'collapsible', label: 'plugin.settings.collapsible', type: 'switch' },
      { key: 'maxVisible', label: 'plugin.settings.maxVisible', type: 'number' },
    ],
  },
  {
    key: 'table',
    name: 'plugin.names.table',
    description: 'plugin.descriptions.table',
    icon: 'Table2',
    category: 'data',
    span: 12,
    version: '1.0.0',
    component: lazy(() => import('./components/TablePlugin.vue')),
    defaultProps: {
      title: '',
      columns: [],
      data: [],
      page: 1,
      pageSize: 10,
      showSelection: true,
      showIndex: true,
      showToolbar: true,
      loading: false,
      paginate: true,
      bordered: false,
      striped: false,
      segmented: true,
      filterable: true,
      editable: false,
      importable: true,
      exportable: true,
    },
    settings: [
      { key: 'title', label: 'plugin.settings.title', type: 'text' },
      { key: 'columns', label: 'plugin.settings.columns', type: 'json' },
      { key: 'pageSize', label: 'plugin.settings.pageSize', type: 'number' },
      { key: 'showSelection', label: 'plugin.settings.showSelection', type: 'switch' },
      { key: 'showIndex', label: 'plugin.settings.showIndex', type: 'switch' },
      { key: 'showToolbar', label: 'plugin.settings.showToolbar', type: 'switch' },
      { key: 'bordered', label: 'plugin.settings.bordered', type: 'switch' },
      { key: 'striped', label: 'plugin.settings.striped', type: 'switch' },
      { key: 'segmented', label: 'plugin.settings.segmented', type: 'switch' },
      { key: 'filterable', label: 'plugin.settings.filterable', type: 'switch' },
      { key: 'editable', label: 'plugin.settings.editable', type: 'switch' },
      { key: 'importable', label: 'plugin.settings.importable', type: 'switch' },
      { key: 'exportable', label: 'plugin.settings.exportable', type: 'switch' },
    ],
  },
  {
    key: 'treeTable',
    name: 'plugin.names.treeTable',
    description: 'plugin.descriptions.treeTable',
    icon: 'Network',
    category: 'data',
    span: 12,
    version: '1.0.0',
    component: lazy(() => import('./components/TreeTablePlugin.vue')),
    defaultProps: {
      title: '',
      columns: [],
      data: [],
      rowKey: 'id',
      defaultExpandAll: true,
      bordered: false,
      striped: false,
      loading: false,
      showToolbar: true,
      showAddButton: true,
      showActions: true,
      actionsWidth: 220,
    },
    settings: [
      { key: 'title', label: 'plugin.settings.title', type: 'text' },
      { key: 'columns', label: 'plugin.settings.columns', type: 'json' },
      { key: 'data', label: 'plugin.settings.data', type: 'json' },
      { key: 'rowKey', label: 'plugin.settings.rowKey', type: 'text' },
      { key: 'defaultExpandAll', label: 'plugin.settings.defaultExpandAll', type: 'switch' },
      { key: 'bordered', label: 'plugin.settings.bordered', type: 'switch' },
      { key: 'striped', label: 'plugin.settings.striped', type: 'switch' },
      { key: 'showAddButton', label: 'plugin.settings.showAddButton', type: 'switch' },
      { key: 'showActions', label: 'plugin.settings.showActions', type: 'switch' },
      { key: 'actionsWidth', label: 'plugin.settings.actionsWidth', type: 'number' },
    ],
  },
  {
    key: 'flow',
    name: 'plugin.names.flow',
    description: 'plugin.descriptions.flow',
    icon: 'Workflow',
    category: 'process',
    span: 12,
    version: '1.0.0',
    component: lazy(() => import('./components/FlowPlugin.vue')),
    defaultProps: {
      title: '',
      processName: '',
      businessTitle: '',
      currentNode: '',
      opinion: '',
      collapsible: true,
      showActions: true,
    },
    settings: [
      { key: 'processName', label: 'plugin.settings.processName', type: 'text' },
      { key: 'businessTitle', label: 'plugin.settings.businessTitle', type: 'text' },
      { key: 'currentNode', label: 'plugin.settings.currentNode', type: 'text' },
      { key: 'collapsible', label: 'plugin.settings.collapsible', type: 'switch' },
      { key: 'showActions', label: 'plugin.settings.showActions', type: 'switch' },
    ],
  },
  {
    key: 'form',
    name: 'plugin.names.form',
    description: 'plugin.descriptions.form',
    icon: 'ClipboardList',
    category: 'form',
    span: 12,
    version: '1.0.0',
    component: lazy(() => import('./components/FormPlugin.vue')),
    defaultProps: {
      title: '',
      description: '',
      fields: [],
      columns: 3,
      preset: {},
      showFillButton: true,
      showActions: true,
    },
    settings: [
      { key: 'title', label: 'plugin.settings.title', type: 'text' },
      { key: 'description', label: 'plugin.settings.description', type: 'text' },
      { key: 'fields', label: 'plugin.settings.fields', type: 'json' },
      { key: 'columns', label: 'plugin.settings.columns', type: 'number' },
      { key: 'preset', label: 'plugin.settings.preset', type: 'json' },
      { key: 'showFillButton', label: 'plugin.settings.showFillButton', type: 'switch' },
    ],
  },
  {
    key: 'tree',
    name: 'plugin.names.tree',
    description: 'plugin.descriptions.tree',
    icon: 'ListTree',
    category: 'structure',
    span: 4,
    version: '1.0.0',
    component: lazy(() => import('./components/TreePlugin.vue')),
    defaultProps: {
      title: '',
      placeholder: '',
      data: [],
      searchable: true,
      collapsible: true,
      defaultExpandAll: true,
    },
    settings: [
      { key: 'title', label: 'plugin.settings.title', type: 'text' },
      { key: 'data', label: 'plugin.settings.data', type: 'json' },
      { key: 'searchable', label: 'plugin.settings.searchable', type: 'switch' },
      { key: 'collapsible', label: 'plugin.settings.collapsible', type: 'switch' },
    ],
  },
]

const PLUGIN_MAP = new Map<PluginKey, PluginDefinition>(PLUGINS.map((plugin) => [plugin.key, plugin]))

/** All built-in plugins in display order */
export function listPlugins(): PluginDefinition[] {
  return PLUGINS
}

export function getPlugin(key: PluginKey): PluginDefinition | undefined {
  return PLUGIN_MAP.get(key)
}

/** Merge saved instance props over the plugin defaults */
export function resolvePluginProps(
  key: PluginKey,
  props?: Record<string, unknown>,
): Record<string, unknown> {
  const plugin = getPlugin(key)
  return { ...(plugin?.defaultProps ?? {}), ...(props ?? {}) }
}
