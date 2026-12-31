<template>
  <el-popover placement="bottom-end" :width="400" trigger="click" popper-class="notification-popper">
    <template #reference>
      <div class="header-action notif-trigger" :title="t('notice.title')">
        <el-icon><Bell /></el-icon>
        <span v-if="count > 0" class="notif-dot" />
      </div>
    </template>

    <div class="notification-panel">
      <div class="notification-tabs">
        <button
          type="button"
          class="notification-tab"
          :class="{ active: activeTab === 'unread' }"
          @click="activeTab = 'unread'"
        >
          <span>{{ t('notice.unread') }}</span>
          <span v-if="count > 0" class="notification-badge">{{ count }}</span>
        </button>
        <button
          type="button"
          class="notification-tab"
          :class="{ active: activeTab === 'read' }"
          @click="activeTab = 'read'"
        >
          <span>{{ t('notice.read') }}</span>
        </button>
      </div>

      <div class="notification-list">
        <div
          v-for="item in visibleItems"
          :key="item.id"
          class="notification-item"
          :class="{ read: !item.unread }"
          @click="readOne(item.id)"
        >
          <span class="notification-tag" :class="`is-${item.category}`">
            {{ t(`notice.categories.${item.category}`) }}
          </span>
          <span class="notification-item-title">{{ labelOf(item.title) }}</span>
          <span class="notification-time">{{ item.time }}</span>
        </div>
        <div v-if="!visibleItems.length" class="notification-empty">
          {{ activeTab === 'unread' ? t('notice.emptyUnread') : t('notice.emptyRead') }}
        </div>
      </div>

      <div class="notification-footer">
        <span class="notification-more" @click="viewAll">
          {{ t('notice.viewMore') }}
          <el-icon><ChevronRight /></el-icon>
        </span>
        <span class="notification-read-all" @click="readAll">{{ t('notice.markAllRead') }}</span>
      </div>
    </div>
  </el-popover>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { ElMessage } from 'element-plus'
import { ChevronRight } from 'lucide-vue-next'
import {
  initialNotifications,
  unreadCount,
  markRead,
  markAllRead,
  type NotificationItem,
} from './utils/notification-utils'

const { t, te } = useI18n()
const items = ref<NotificationItem[]>(initialNotifications())
const activeTab = ref<'unread' | 'read'>('unread')
const count = computed(() => unreadCount(items.value))
const visibleItems = computed(() =>
  items.value.filter((item) => (activeTab.value === 'unread' ? item.unread : !item.unread))
)

const labelOf = (value: string) => (te(value) ? t(value) : value)
const readOne = (id: number) => {
  items.value = markRead(items.value, id)
}
const readAll = () => {
  items.value = markAllRead(items.value)
}
const viewAll = () => {
  ElMessage.info(t('message.viewAllPlaceholder'))
}
</script>

<style scoped lang="scss">
.notif-trigger {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  color: var(--amms-header-text);
  cursor: pointer;
  transition: color 0.2s;

  &:hover {
    color: var(--amms-header-hover);
  }
}

.notif-dot {
  position: absolute;
  top: -1px;
  right: -4px;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #2563eb;
}

.notification-panel {
  margin: -12px -16px;
}

.notification-tabs {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 4px;
  margin: 14px 16px 6px;
  padding: 3px;
  border-radius: var(--amms-radius);
  background: var(--amms-pref-card);

  .notification-tab {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    height: 34px;
    border: none;
    border-radius: var(--amms-radius-sm);
    background: transparent;
    color: var(--amms-text-secondary);
    font-size: 14px;
    cursor: pointer;
    transition: all 0.2s;

    &:hover {
      color: var(--amms-primary);
    }

    &.active {
      background: var(--amms-pref-panel);
      color: var(--amms-primary);
      font-weight: 600;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
    }
  }

  .notification-badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 18px;
    height: 18px;
    padding: 0 5px;
    border-radius: 9px;
    background: #f5222d;
    color: #ffffff;
    font-size: 12px;
    font-weight: 500;
    line-height: 1;
  }
}

.notification-list {
  max-height: 340px;
  overflow-y: auto;
}

.notification-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 13px 16px;
  border-bottom: 1px solid var(--amms-border);
  cursor: pointer;
  transition: background 0.2s;

  &:hover {
    background: var(--amms-pref-card);
  }

  .notification-tag {
    flex-shrink: 0;
    padding: 3px 10px;
    border-radius: 999px;
    font-size: 12px;
    line-height: 1.4;
    white-space: nowrap;

    &.is-system {
      background: color-mix(in srgb, var(--amms-primary) 12%, transparent);
      color: var(--amms-primary);
    }

    &.is-notice {
      background: color-mix(in srgb, #16a34a 14%, transparent);
      color: #16a34a;
    }

    &.is-todo {
      background: color-mix(in srgb, #d97706 14%, transparent);
      color: #d97706;
    }
  }

  .notification-item-title {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 13px;
    color: var(--amms-primary);
  }

  &.read .notification-item-title {
    color: var(--amms-text-secondary);
  }

  .notification-time {
    flex-shrink: 0;
    font-size: 12px;
    color: var(--amms-text-secondary);
    font-variant-numeric: tabular-nums;
  }
}

.notification-empty {
  padding: 40px 0;
  text-align: center;
  font-size: 13px;
  color: var(--amms-text-muted);
}

.notification-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;

  .notification-more,
  .notification-read-all {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    font-size: 13px;
    color: var(--amms-primary);
    cursor: pointer;

    &:hover {
      opacity: 0.8;
    }
  }
}

:global(html.dark) .notification-item {
  .notification-tag.is-notice {
    color: #4ade80;
  }

  .notification-tag.is-todo {
    color: #fbbf24;
  }
}
</style>
