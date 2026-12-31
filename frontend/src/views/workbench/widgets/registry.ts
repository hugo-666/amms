// Workbench widget registry: catalog metadata separated from lazy-loaded components.

import { defineAsyncComponent, type Component } from 'vue'
import type { WidgetItem } from './types'

const lazy = (loader: () => Promise<{ default: Component }>) => defineAsyncComponent(loader)

/** Widget key -> standalone component (loaded on demand). */
export const WIDGET_COMPONENTS: Record<string, Component> = {
  todo: lazy(() => import('./TodoWidget.vue')),
  flow: lazy(() => import('./FlowWidget.vue')),
  warning: lazy(() => import('./WarningWidget.vue')),
  notice: lazy(() => import('./NoticeWidget.vue')),
  memo: lazy(() => import('./MemoWidget.vue')),
  links: lazy(() => import('./LinksWidget.vue')),
  apps: lazy(() => import('./AppsWidget.vue')),
}

export const BUSINESS_WIDGETS: WidgetItem[] = [
  { key: 'todo', name: 'widget.names.todo', icon: 'Bell', size: 'medium', category: 'business' },
  { key: 'flow', name: 'widget.names.flow', icon: 'FileText', size: 'medium', category: 'business' },
  { key: 'warning', name: 'widget.names.warning', icon: 'TriangleAlert', size: 'medium', category: 'business' },
  { key: 'notice', name: 'widget.names.notice', icon: 'Monitor', size: 'medium', category: 'business' },
]

export const PERSONAL_WIDGETS: WidgetItem[] = [
  { key: 'memo', name: 'widget.names.memo', icon: 'StickyNote', size: 'small', category: 'personal' },
  { key: 'links', name: 'widget.names.links', icon: 'Link', size: 'small', category: 'personal' },
  { key: 'apps', name: 'widget.names.apps', icon: 'ChartColumn', size: 'large', category: 'personal' },
]

export const ALL_WIDGETS: WidgetItem[] = [...BUSINESS_WIDGETS, ...PERSONAL_WIDGETS]

export function findWidget(key: string): WidgetItem | undefined {
  return ALL_WIDGETS.find((w) => w.key === key)
}

export function resolveWidgetComponent(key: string): Component | undefined {
  return WIDGET_COMPONENTS[key]
}
