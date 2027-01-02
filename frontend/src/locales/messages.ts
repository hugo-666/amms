import type { LocaleKey } from './config'

import app from './en-US/app.json'
import common from './en-US/common.json'
import error from './en-US/error.json'
import header from './en-US/header.json'
import layout from './en-US/layout.json'
import login from './en-US/login.json'
import menu from './en-US/menu.json'
import message from './en-US/message.json'
import notice from './en-US/notice.json'
import placeholder from './en-US/placeholder.json'
import plugin from './en-US/plugin.json'
import role from './en-US/role.json'
import pref from './en-US/pref.json'
import search from './en-US/search.json'
import tab from './en-US/tab.json'
import user from './en-US/user.json'
import department from './en-US/department.json'
import permission from './en-US/permission.json'
import platform from './en-US/platform.json'
import widget from './en-US/widget.json'

import zhCommon from './zh-CN/common.json'
import zhError from './zh-CN/error.json'
import zhHeader from './zh-CN/header.json'
import zhLayout from './zh-CN/layout.json'
import zhLogin from './zh-CN/login.json'
import zhMenu from './zh-CN/menu.json'
import zhMessage from './zh-CN/message.json'
import zhNotice from './zh-CN/notice.json'
import zhPlaceholder from './zh-CN/placeholder.json'
import zhPlugin from './zh-CN/plugin.json'
import zhRole from './zh-CN/role.json'
import zhPref from './zh-CN/pref.json'
import zhSearch from './zh-CN/search.json'
import zhTab from './zh-CN/tab.json'
import zhUser from './zh-CN/user.json'
import zhDepartment from './zh-CN/department.json'
import zhPermission from './zh-CN/permission.json'
import zhPlatform from './zh-CN/platform.json'
import zhWidget from './zh-CN/widget.json'
import zhApp from './zh-CN/app.json'

import twApp from './zh-TW/app.json'
import twCommon from './zh-TW/common.json'
import twError from './zh-TW/error.json'
import twHeader from './zh-TW/header.json'
import twLayout from './zh-TW/layout.json'
import twLogin from './zh-TW/login.json'
import twMenu from './zh-TW/menu.json'
import twMessage from './zh-TW/message.json'
import twNotice from './zh-TW/notice.json'
import twPlaceholder from './zh-TW/placeholder.json'
import twPlugin from './zh-TW/plugin.json'
import twRole from './zh-TW/role.json'
import twPref from './zh-TW/pref.json'
import twSearch from './zh-TW/search.json'
import twTab from './zh-TW/tab.json'
import twUser from './zh-TW/user.json'
import twDepartment from './zh-TW/department.json'
import twPermission from './zh-TW/permission.json'
import twPlatform from './zh-TW/platform.json'
import twWidget from './zh-TW/widget.json'

/**
 * Static per-module JSON packs. English is the key source; CI verifies that
 * every locale exposes the exact same module files and key paths.
 */
export const enUS = {
  app,
  common,
  error,
  header,
  layout,
  login,
  menu,
  message,
  notice,
  placeholder,
  plugin,
  pref,
  role,
  search,
  tab,
  user,
  department,
  permission,
  platform,
  widget,
}

export type MessageSchema = typeof enUS

export const LOCALE_MESSAGES: Record<LocaleKey, MessageSchema> = {
  'en-US': enUS,
  'zh-CN': {
    app: zhApp,
    common: zhCommon,
    error: zhError,
    header: zhHeader,
    layout: zhLayout,
    login: zhLogin,
    menu: zhMenu,
    message: zhMessage,
    notice: zhNotice,
    placeholder: zhPlaceholder,
    plugin: zhPlugin,
    pref: zhPref,
    role: zhRole,
    search: zhSearch,
    tab: zhTab,
    user: zhUser,
    department: zhDepartment,
    permission: zhPermission,
    platform: zhPlatform,
    widget: zhWidget,
  },
  'zh-TW': {
    app: twApp,
    common: twCommon,
    error: twError,
    header: twHeader,
    layout: twLayout,
    login: twLogin,
    menu: twMenu,
    message: twMessage,
    notice: twNotice,
    placeholder: twPlaceholder,
    plugin: twPlugin,
    pref: twPref,
    role: twRole,
    search: twSearch,
    tab: twTab,
    user: twUser,
    department: twDepartment,
    permission: twPermission,
    platform: twPlatform,
    widget: twWidget,
  },
}
