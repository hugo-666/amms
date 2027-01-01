<template>
  <div class="menu-settings">
    <BuilderCard :title="t('plugin.menuSettings.title')" :description="t('plugin.menuSettings.desc')">
      <template #actions>
        <el-button size="small" type="primary" :icon="Plus" @click="openCreate">
          {{ t('plugin.menuSettings.create') }}
        </el-button>
      </template>
      <el-table :data="flatMenus" size="small" row-key="id" border>
        <el-table-column prop="name" :label="t('plugin.menuSettings.name')" min-width="200">
          <template #default="{ row }">
            <span :style="{ paddingLeft: `${row.depth * 18}px` }">{{ displayName(row) }}</span>
            <el-tag size="small" :type="TYPE_TAG[row.menuType ?? 'C']" effect="plain" class="name-tag">
              {{ t(TYPE_LABEL[row.menuType ?? 'C']) }}
            </el-tag>
            <el-tag v-if="row.builtin" size="small" type="info" effect="plain" class="name-tag">
              {{ t('plugin.pageSettings.builtin') }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="code" :label="t('plugin.menuSettings.code')" min-width="130" />
        <el-table-column prop="path" :label="t('plugin.menuSettings.path')" min-width="170" />
        <el-table-column prop="permission" :label="t('plugin.menuSettings.permission')" min-width="190">
          <template #default="{ row }">
            <code v-if="row.permission">{{ row.permission }}</code>
            <span v-else class="muted">—</span>
          </template>
        </el-table-column>
        <el-table-column prop="sort" :label="t('plugin.menuSettings.sort')" width="80" />
        <el-table-column :label="t('plugin.menuSettings.actions')" width="140" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="openEdit(row)">
              {{ t('plugin.menuSettings.edit') }}
            </el-button>
            <el-button
              link
              type="danger"
              size="small"
              :disabled="row.builtin"
              @click="removeMenu(row)"
            >
              {{ t('plugin.menuSettings.delete') }}
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </BuilderCard>

    <el-dialog
      v-model="dialogOpen"
      :title="editingId ? t('plugin.menuSettings.edit') : t('plugin.menuSettings.create')"
      width="560px"
    >
      <el-form label-width="130px" size="small">
        <el-form-item :label="t('plugin.menuSettings.code')">
          <el-input v-model="form.code" :disabled="!!editingId" />
        </el-form-item>
        <el-form-item :label="t('plugin.menuSettings.name')">
          <el-input v-model="form.name" />
        </el-form-item>
        <el-form-item v-if="!editingId" :label="t('plugin.menuSettings.parent')">
          <el-select v-model="form.parentId" clearable>
            <el-option v-for="item in flatMenus" :key="item.id" :label="item.name" :value="item.id" />
          </el-select>
        </el-form-item>
        <el-form-item :label="t('plugin.menuSettings.icon')">
          <el-input v-model="form.icon" />
        </el-form-item>
        <el-form-item :label="t('plugin.menuSettings.permission')">
          <el-select v-model="form.permission" clearable filterable allow-create>
            <el-option v-for="item in permissions" :key="item.code" :label="item.code" :value="item.code" />
          </el-select>
        </el-form-item>
        <el-form-item v-if="editingId && !builtinEditing" :label="t('plugin.menuSettings.path')">
          <el-input v-model="form.path" />
        </el-form-item>
        <el-form-item :label="t('plugin.menuSettings.sort')">
          <el-input-number v-model="form.sort" :min="0" :max="999" />
        </el-form-item>
        <el-form-item :label="t('plugin.menuSettings.visible')">
          <el-switch v-model="form.visible" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogOpen = false">{{ t('plugin.table.cancel') }}</el-button>
        <el-button type="primary" @click="submit">
          {{ t('plugin.table.confirm') }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { ElMessage } from 'element-plus'
import { Plus } from 'lucide-vue-next'
import BuilderCard from '@/plugins/components/BuilderCard.vue'
import { pageConfigService } from '@/services/page-config'
import { rolesService } from '@/services/roles'
import type { MenuNode } from '@/types/page-config'
import type { PermissionItem } from '@/types/role'

interface FlatMenu extends MenuNode {
  depth: number
}

/** Node type labels/tags mirror the permission page so the resource tree reads consistently. */
const TYPE_LABEL: Record<'M' | 'C' | 'F', string> = {
  M: 'permission.typeDirectory',
  C: 'permission.typeMenu',
  F: 'permission.typeButton',
}
const TYPE_TAG: Record<'M' | 'C' | 'F', 'info' | 'success' | 'warning'> = {
  M: 'info',
  C: 'success',
  F: 'warning',
}

const { t, te } = useI18n()
const menus = ref<MenuNode[]>([])
const permissions = ref<PermissionItem[]>([])
const dialogOpen = ref(false)
const editingId = ref<number | null>(null)
const builtinEditing = ref(false)

/** Button rows show their localized action name (新增/编辑/...); other rows keep the stored name. */
function displayName(row: FlatMenu): string {
  if (row.menuType === 'F') {
    const action = (row.permission ?? row.code).split(':').pop() ?? ''
    const key = `common.action.${action}`
    if (te(key)) return t(key) as string
  }
  return row.name
}

const form = reactive({
  code: '',
  name: '',
  parentId: null as number | null,
  icon: '',
  path: '',
  permission: '',
  sort: 0,
  visible: true,
})

const flatMenus = computed<FlatMenu[]>(() => {
  const result: FlatMenu[] = []
  const walk = (nodes: MenuNode[], depth: number) => {
    for (const node of nodes) {
      if (node.source === 'module') continue
      result.push({ ...node, depth })
      if (node.children?.length) walk(node.children, depth + 1)
    }
  }
  walk(menus.value, 0)
  return result
})

async function load(): Promise<void> {
  try {
    const [allMenus, perms] = await Promise.all([
      pageConfigService.menuAll(),
      rolesService.permissions(),
    ])
    menus.value = allMenus
    permissions.value = perms
  } catch {
    ElMessage.error(t('plugin.pageSettings.loadFailed'))
  }
}

function openCreate(): void {
  editingId.value = null
  builtinEditing.value = false
  Object.assign(form, {
    code: '', name: '', parentId: null, icon: 'LayoutGrid',
    path: '', permission: '', sort: 10, visible: true,
  })
  dialogOpen.value = true
}

function openEdit(menu: MenuNode): void {
  editingId.value = menu.id
  builtinEditing.value = menu.builtin
  Object.assign(form, {
    code: menu.code,
    name: menu.name,
    parentId: menu.parentId,
    icon: menu.icon || '',
    path: menu.path || '',
    permission: menu.permission || '',
    sort: menu.sort,
    visible: menu.visible === 1,
  })
  dialogOpen.value = true
}

async function submit(): Promise<void> {
  try {
    if (editingId.value) {
      await pageConfigService.menuUpdate(editingId.value, {
        name: form.name,
        parentId: form.parentId,
        icon: form.icon,
        permission: form.permission,
        sort: form.sort,
        visible: form.visible ? 1 : 0,
        ...(builtinEditing.value ? {} : { path: form.path }),
      })
    } else {
      await pageConfigService.menuCreate({
        code: form.code,
        name: form.name,
        parentId: form.parentId,
        icon: form.icon,
        permission: form.permission,
        sort: form.sort,
        visible: form.visible ? 1 : 0,
      })
    }
    dialogOpen.value = false
    await load()
    ElMessage.success(t('plugin.menuSettings.saved'))
  } catch {
    ElMessage.error(t('plugin.menuSettings.saveFailed'))
  }
}

async function removeMenu(menu: MenuNode): Promise<void> {
  try {
    await pageConfigService.menuDelete(menu.id)
    await load()
    ElMessage.success(t('plugin.menuSettings.deleted'))
  } catch {
    ElMessage.error(t('plugin.menuSettings.deleteFailed'))
  }
}

onMounted(() => void load())
</script>

<style scoped lang="scss">
.menu-settings {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.name-tag {
  margin-left: 8px;
}

.muted {
  color: var(--amms-text-muted);
}
</style>
