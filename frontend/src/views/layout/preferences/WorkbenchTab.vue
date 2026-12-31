<template>
  <div class="pref-panel-body">
    <!-- Workbench cards -->
    <section class="pref-section">
      <div class="pref-section-title">{{ t('pref.sections.cards') }}</div>
      <div v-for="card in ALL_WIDGETS" :key="card.key" class="pref-row" :class="{ 'is-disabled': cardsDisabled }">
        <span class="pref-row-label">{{ t(card.name) }}</span>
        <el-switch v-model="prefs.cardModules[card.key]" :disabled="cardsDisabled" />
      </div>
      <div class="pref-hint">{{ t('pref.hints.modules') }}</div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { ALL_WIDGETS } from '@/views/workbench/widgets/registry'
import { usePreferencesStore } from '@/stores/preferences'
import { useModulesStore } from '@/stores/modules'

const { t } = useI18n()
const prefsStore = usePreferencesStore()
const modulesStore = useModulesStore()
const prefs = prefsStore.prefs

const cardsDisabled = computed(() => !modulesStore.enabled('workbenchCards'))
</script>
