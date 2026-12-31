import { MENU_NODES, type MenuNode } from './menu-data'

export interface SearchEntry {
  path: string
  /** i18n key under menu */
  title: string
  /** i18n key under menu */
  parent?: string
  keywords: string
  icon: string
}

// Build search entries from the menu tree so pages are declared in one place only.
const toEntries = (nodes: MenuNode[], parent?: MenuNode): SearchEntry[] =>
  nodes.flatMap((node) => {
    if (node.children?.length) return toEntries(node.children, node)
    if (!node.path) return []
    return [
      {
        path: node.path,
        title: node.i18nKey ? `menu.${node.i18nKey}` : node.title,
        ...(parent?.i18nKey ? { parent: `menu.${parent.i18nKey}` } : {}),
        keywords: node.keywords ?? '',
        icon: node.icon,
      },
    ]
  })

/** Derive command-search entries from a (filtered) menu tree. */
export function buildSearchEntries(nodes: MenuNode[] = MENU_NODES): SearchEntry[] {
  return toEntries(nodes)
}

export const SEARCH_ENTRIES: SearchEntry[] = buildSearchEntries()

// First letters of each whitespace-separated word, e.g. "zhgl account" -> "za".
const initialsOf = (text: string): string =>
  text
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word[0])
    .join('')

// Matches by substring in any field, or by the first-letter abbreviation of a field.
// `translate` is injected by the caller so localized labels are searchable too.
export function matchEntries(
  entries: SearchEntry[],
  query: string,
  translate: (key: string) => string = (key) => key
): SearchEntry[] {
  const q = query.trim().toLowerCase()
  if (!q) return entries
  return entries.filter((entry) => {
    const fields = [
      translate(entry.title),
      entry.parent ? translate(entry.parent) : '',
      entry.keywords,
    ]
    return fields.some((field) => {
      const text = field.toLowerCase()
      return text.includes(q) || initialsOf(text).includes(q)
    })
  })
}
