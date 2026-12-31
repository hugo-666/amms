// v-permission / v-role directives: hide an element when the session lacks the
// required permission code or role. Requirements accept a single code or a list
// (any-of). Permissions are loaded before any guarded route renders, so a removed
// element never needs to be restored during the same session.

import type { Directive, DirectiveBinding } from 'vue'
import { usePermissionStore } from '@/stores/permission'

type Requirement = string | string[]

function toggle(el: HTMLElement, allowed: boolean): void {
  if (allowed) return
  el.remove()
}

export const vPermission: Directive<HTMLElement, Requirement> = {
  mounted(el, binding: DirectiveBinding<Requirement>) {
    toggle(el, usePermissionStore().hasPermission(binding.value))
  },
  updated(el, binding: DirectiveBinding<Requirement>) {
    toggle(el, usePermissionStore().hasPermission(binding.value))
  },
}

export const vRole: Directive<HTMLElement, Requirement> = {
  mounted(el, binding: DirectiveBinding<Requirement>) {
    toggle(el, usePermissionStore().hasRole(binding.value))
  },
  updated(el, binding: DirectiveBinding<Requirement>) {
    toggle(el, usePermissionStore().hasRole(binding.value))
  },
}
