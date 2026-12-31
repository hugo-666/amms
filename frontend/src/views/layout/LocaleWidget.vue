<template>
  <el-dropdown trigger="click" popper-class="amms-locale-popper" @command="selectLocale">
    <el-icon
      class="header-action locale-trigger"
      role="button"
      tabindex="0"
      :aria-label="t('app.locale')"
      :title="t('app.locale')"
    >
      <Globe />
    </el-icon>
    <template #dropdown>
      <el-dropdown-menu>
        <el-dropdown-item
          v-for="locale in SUPPORTED_LOCALES"
          :key="locale.value"
          :command="locale.value"
          :class="{ 'is-active-item': prefs.locale === locale.value }"
        >
          <span class="dropdown-item">
            <span class="locale-dot" :class="{ active: prefs.locale === locale.value }">
              <Check v-if="prefs.locale === locale.value" />
            </span>
            {{ locale.nativeLabel }}
          </span>
        </el-dropdown-item>
      </el-dropdown-menu>
    </template>
  </el-dropdown>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { Check, Globe } from 'lucide-vue-next'
import { SUPPORTED_LOCALES } from '@/locales'
import { usePreferencesStore } from '@/stores/preferences'

const { t } = useI18n()
const prefsStore = usePreferencesStore()
const prefs = prefsStore.prefs

const selectLocale = (locale: string) => prefsStore.setLocale(locale)
</script>

<style scoped lang="scss">
.header-action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  color: var(--amms-header-text);
  cursor: pointer;
  transition: color 0.2s;
  outline: none;

  &:hover {
    color: var(--amms-header-hover);
  }
}

.dropdown-item {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  font-size: 13px;
}

.locale-dot {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 14px;
  height: 14px;
  font-size: 12px;

  svg {
    width: 12px;
    height: 12px;
  }
}
</style>
