<script setup lang="ts">
import { Switch } from '@element-plus/icons-vue'
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { useAuthStore } from '@/stores/auth'

interface Portal {
  key: string
  label: string
  home: string
}

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()

// 根据角色返回可访问的端（管理员三端、教师两端、学生仅学生端）
const portals = computed<Portal[]>(() => {
  if (auth.role === 'admin') {
    return [
      { key: 'admin', label: '管理端', home: '/admin/overview' },
      { key: 'teacher', label: '教师端', home: '/teacher/problems' },
      { key: 'student', label: '学生端', home: '/student/problems' },
    ]
  }
  if (auth.role === 'teacher') {
    return [
      { key: 'teacher', label: '教师端', home: '/teacher/problems' },
      { key: 'student', label: '学生端', home: '/student/problems' },
    ]
  }
  return []
})

const currentKey = computed(() => {
  const path = route.path
  if (path.startsWith('/admin')) return 'admin'
  if (path.startsWith('/teacher')) return 'teacher'
  if (path.startsWith('/student')) return 'student'
  return ''
})

function switchTo(key: string) {
  const target = portals.value.find((p) => p.key === key)
  if (target && target.key !== currentKey.value) {
    router.push(target.home)
  }
}
</script>

<template>
  <el-dropdown v-if="portals.length > 1" class="portal-switcher" @command="switchTo">
    <span class="switcher">
      <el-icon><Switch /></el-icon>
      <span class="label">
        {{ portals.find((p) => p.key === currentKey)?.label || '切换端' }}
      </span>
    </span>
    <template #dropdown>
      <el-dropdown-menu>
        <el-dropdown-item
          v-for="p in portals"
          :key="p.key"
          :command="p.key"
          :class="{ active: p.key === currentKey }"
        >
          <el-icon v-if="p.key === currentKey"><Select /></el-icon>
          {{ p.label }}
        </el-dropdown-item>
      </el-dropdown-menu>
    </template>
  </el-dropdown>
</template>

<script lang="ts">
import { Select } from '@element-plus/icons-vue'
export default { components: { Select } }
</script>

<style scoped>
.portal-switcher {
  margin-right: 16px;
}
.switcher {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  cursor: pointer;
  color: #409eff;
  font-weight: 600;
  padding: 4px 10px;
  border: 1px solid #d9ecff;
  border-radius: 14px;
  background: #ecf5ff;
  transition: all 0.2s;
}
.switcher:hover {
  background: #d9ecff;
}
.label {
  font-size: 13px;
}
:deep(.el-dropdown-menu__item.active) {
  color: #409eff;
  font-weight: 600;
}
</style>
