<template>
  <el-config-provider :locale="elementLocale">
    <router-view />
  </el-config-provider>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { ElConfigProvider } from 'element-plus'
import { i18n, resolveElementLocale } from '@/locales'

const elementLocale = computed(() => resolveElementLocale(i18n.global.locale.value))
</script>
