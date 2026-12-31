<template>
  <section class="plugin-card" :class="{ 'is-fullscreen': fullscreen, 'is-flush': flush }">
    <header v-if="title || $slots.title || $slots.actions" class="plugin-card-header">
      <div class="plugin-card-title">
        <slot name="title">{{ title }}</slot>
      </div>
      <div class="plugin-card-actions">
        <slot name="actions" />
      </div>
    </header>
    <div class="plugin-card-body" :class="{ 'no-padding': noPadding }">
      <slot />
    </div>
    <footer v-if="$slots.footer" class="plugin-card-footer">
      <slot name="footer" />
    </footer>
  </section>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    title?: string
    /** remove body padding (tables / trees render edge-to-edge) */
    noPadding?: boolean
    /** remove card border/shadow when embedded inside another surface */
    flush?: boolean
    fullscreen?: boolean
  }>(),
  { title: '', noPadding: false, flush: false, fullscreen: false },
)
</script>

<style scoped lang="scss">
.plugin-card {
  display: flex;
  flex-direction: column;
  min-width: 0;
  background: var(--amms-pref-panel);
  border: 1px solid var(--amms-wb-card-border);
  border-radius: var(--amms-radius);
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.05);

  &.is-flush {
    border: 0;
    box-shadow: none;
    border-radius: 0;
  }

  &.is-fullscreen {
    position: fixed;
    inset: 0;
    z-index: 2100;
    border-radius: 0;
    border: 0;
    box-shadow: none;
    background: var(--amms-bg);
  }
}

.plugin-card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 48px;
  padding: 10px 16px;
  border-bottom: 1px solid var(--amms-wb-divider);
}

.plugin-card-title {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--amms-text-main);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.plugin-card-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.plugin-card-body {
  flex: 1;
  min-width: 0;
  padding: 16px;

  &.no-padding {
    padding: 0;
  }
}

.plugin-card-footer {
  padding: 10px 16px;
  border-top: 1px solid var(--amms-wb-divider);
}
</style>
