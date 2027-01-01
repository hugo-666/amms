<template>
  <div class="dynamic-page">
    <el-skeleton v-if="loading" :rows="6" animated class="dynamic-page-state" />
    <el-result v-else-if="error || !page" icon="warning" :title="t('plugin.pageUnpublished')" :sub-title="String(route.params.pageCode || '')">
      <template #extra>
        <el-button type="primary" @click="router.push('/workbench')">
          {{ t('placeholder.backToWorkbench') }}
        </el-button>
      </template>
    </el-result>
    <PageRenderer v-else :layout="layout" />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import PageRenderer from '@/plugins/PageRenderer.vue'
import { pageConfigService } from '@/services/page-config'
import type { PageItem, PageLayout } from '@/types/page-config'

const route = useRoute()
const router = useRouter()
const { t } = useI18n()

const page = ref<PageItem | null>(null)
const loading = ref(false)
const error = ref(false)

const layout = computed<PageLayout>(() => {
  if (!page.value?.layoutJson) return { items: [] }
  try {
    const parsed = JSON.parse(page.value.layoutJson) as PageLayout
    return parsed && Array.isArray(parsed.items) ? parsed : { items: [] }
  } catch {
    return { items: [] }
  }
})

async function loadPage(code: string): Promise<void> {
  if (!code) return
  loading.value = true
  error.value = false
  page.value = null
  try {
    page.value = await pageConfigService.pageRuntime(code)
    if (page.value.name) document.title = page.value.name
  } catch {
    error.value = true
  } finally {
    loading.value = false
  }
}

watch(() => route.params.pageCode, (code) => void loadPage(String(code || '')), { immediate: true })
</script>

<style scoped lang="scss">
.dynamic-page {
  min-height: 100%;
}

.dynamic-page-state {
  min-height: 320px;
}
</style>
