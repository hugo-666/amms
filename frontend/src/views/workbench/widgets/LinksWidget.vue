<template>
  <div class="links-widget">
    <a
      v-for="link in links"
      :key="link.name"
      class="link-item"
      :href="link.url"
      :target="link.url.startsWith('http') ? '_blank' : undefined"
      :rel="link.url.startsWith('http') ? 'noopener noreferrer' : undefined"
    >
      <span>{{ t(link.name) }}</span>
      <el-icon v-if="link.url.startsWith('http')" class="link-ext-icon"><ExternalLink /></el-icon>
    </a>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { ExternalLink } from 'lucide-vue-next'

const { t } = useI18n()
const links = [
  { name: 'AMMS Admin', url: '/workbench' },
  { name: 'widget.links.vueDoc', url: 'https://vuejs.org' },
  { name: 'widget.links.elementDoc', url: 'https://element-plus.org' },
]
</script>

<style scoped lang="scss">
.links-widget {
  display: flex;
  flex-direction: column;
  gap: 10px;

  .link-item {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 13px;
    color: var(--amms-primary);

    &:hover {
      text-decoration: underline;
    }

    .link-ext-icon {
      font-size: 13px;
    }
  }
}
</style>
