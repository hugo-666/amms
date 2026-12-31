<template>
  <div class="memo-widget">
    <el-input
      v-model="memoText"
      type="textarea"
      :rows="3"
      :placeholder="t('widget.memo.placeholder')"
      size="small"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { SETTING_KEYS, userSettings } from '@/services/settings'

const { t } = useI18n()
const memoText = ref(userSettings.get(SETTING_KEYS.workbenchMemo) || '')
watch(memoText, (val) => userSettings.set(SETTING_KEYS.workbenchMemo, val))
</script>

<style scoped lang="scss">
.memo-widget {
  height: 100%;

  :deep(.el-textarea__inner) {
    height: 100%;
  }
}
</style>
