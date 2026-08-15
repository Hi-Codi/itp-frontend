<script setup lang="ts">
import { onMounted, ref } from 'vue'

import http from '@/api/http'

interface LogItem {
  id: number
  username: string
  action: string
  detail: string
  ip: string
  createdAt: string
}

const list = ref<LogItem[]>([])
const loading = ref(false)

const actionMap: Record<
  string,
  { label: string; type: 'success' | 'danger' | 'warning' | 'primary' | 'info' }
> = {
  login: { label: '登录', type: 'success' },
  login_fail: { label: '登录失败', type: 'danger' },
  user_create: { label: '创建用户', type: 'primary' },
  user_delete: { label: '删除用户', type: 'danger' },
  review: { label: '题目审核', type: 'warning' },
}

onMounted(async () => {
  loading.value = true
  try {
    const data = await http.get<LogItem[]>('/stats/audit-logs')
    list.value = data
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <el-card shadow="never">
    <template #header>操作日志（最近 200 条）</template>
    <el-table :data="list" v-loading="loading">
      <el-table-column prop="id" label="ID" width="80" />
      <el-table-column prop="username" label="用户" width="120" />
      <el-table-column label="操作" width="130">
        <template #default="{ row }">
          <el-tag :type="actionMap[row.action]?.type" size="small">
            {{ actionMap[row.action]?.label || row.action }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="detail" label="详情" min-width="220" show-overflow-tooltip />
      <el-table-column prop="ip" label="IP" width="140" />
      <el-table-column prop="createdAt" label="时间" width="180" />
    </el-table>
  </el-card>
</template>
