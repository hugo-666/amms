// Reusable page-layout plugins (search, table, flow, form, tree).
export { default as PluginRenderer } from './PluginRenderer.vue'
export { default as PluginCard } from './components/PluginCard.vue'
export { default as SearchPlugin } from './components/SearchPlugin.vue'
export { default as TablePlugin } from './components/TablePlugin.vue'
export { default as TreeTablePlugin } from './components/TreeTablePlugin.vue'
export { default as FlowPlugin } from './components/FlowPlugin.vue'
export { default as FormPlugin } from './components/FormPlugin.vue'
export { default as TreePlugin } from './components/TreePlugin.vue'
export {
  listPlugins,
  getPlugin,
  resolvePluginProps,
} from './registry'
export type {
  PluginKey,
  PluginCategory,
  PluginSettingField,
  PluginDefinition,
  PluginInstance,
  PluginOption,
  SearchField,
  TableColumn,
  FormField,
  FormFieldType,
  TreeNodeItem,
} from './types'
