<template>
  <el-drawer
    :model-value="visible"
    direction="rtl"
    size="420px"
    :with-header="false"
    append-to-body
    modal-class="pref-drawer-modal"
    class="pref-drawer"
    @update:model-value="onUpdate"
  >
    <div class="pref-panel">
      <div class="pref-header">
        <span class="pref-header-title">{{ t('pref.title') }}</span>
        <div class="pref-header-actions">
          <el-icon class="pref-header-action" :title="t('pref.reset')" @click="onReset">
            <RotateCw />
            <span class="pref-header-dot" />
          </el-icon>
          <el-icon class="pref-header-action" :title="t('search.close')" @click="close">
            <X />
          </el-icon>
        </div>
      </div>

      <div class="pref-tabs">
        <button
          v-for="tab in tabs"
          :key="tab.key"
          type="button"
          class="pref-tab"
          :class="{ active: activeTab === tab.key }"
          @click="activeTab = tab.key"
        >
          {{ t(tab.label) }}
        </button>
      </div>

      <div class="pref-body">
        <component :is="currentComponent" />
      </div>

      <div class="pref-footer">
        <span class="pref-footer-clear" @click="onClear">{{ t('pref.clearCache') }}</span>
      </div>
    </div>
  </el-drawer>
</template>

<script setup lang="ts">
import { computed, defineAsyncComponent, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { RotateCw, X } from 'lucide-vue-next'

// Each tab is a standalone chunk, requested only when that tab is selected.
const AppearanceTab = defineAsyncComponent(() => import('./preferences/AppearanceTab.vue'))
const LayoutTab = defineAsyncComponent(() => import('./preferences/LayoutTab.vue'))
const GeneralTab = defineAsyncComponent(() => import('./preferences/GeneralTab.vue'))
const WorkbenchTab = defineAsyncComponent(() => import('./preferences/WorkbenchTab.vue'))
import { usePreferencesStore } from '@/stores/preferences'
import { useUserStore } from '@/stores/user'
import { userSettings } from '@/services/settings'

defineProps<{ visible: boolean }>()
const emit = defineEmits<{ 'update:visible': [value: boolean] }>()

const router = useRouter()
const { t } = useI18n()
const prefsStore = usePreferencesStore()
const userStore = useUserStore()

const tabs = [
  { key: 'appearance', label: 'pref.tabs.appearance', component: AppearanceTab },
  { key: 'layout', label: 'pref.tabs.layout', component: LayoutTab },
  { key: 'general', label: 'pref.tabs.general', component: GeneralTab },
  { key: 'workbench', label: 'pref.tabs.workbench', component: WorkbenchTab },
]

const activeTab = ref('appearance')
const currentComponent = computed(
  () => tabs.find((tab) => tab.key === activeTab.value)?.component ?? AppearanceTab
)

const onUpdate = (value: boolean) => emit('update:visible', value)
const close = () => emit('update:visible', false)

const onReset = () => {
  prefsStore.reset()
  ElMessage.success(t('message.prefsReset'))
}

const onClear = () => {
  userSettings.clear()
  prefsStore.reload()
  userStore.logout()
  close()
  router.push('/login')
  ElMessage.success(t('message.cacheCleared'))
}
</script>
