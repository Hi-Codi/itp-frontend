<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { Bell } from '@element-plus/icons-vue'

import http from '@/api/http'

interface NotificationItem {
  id: number
  title: string
  content: string
  type: string
  read: boolean
  createdAt: string
}

const unreadCount = ref(0)
const list = ref<NotificationItem[]>([])
const popVisible = ref(false)

async function fetchUnread() {
  try {
    const data = await http.get<{ count: number }>('/notifications/unread-count')
    unreadCount.value = data.count
  } catch {
    // 忽略
  }
}

async function fetchList() {
  const data = await http.get<NotificationItem[]>('/notifications')
  list.value = data
}

function openPanel() {
  popVisible.value = true
  fetchList()
  fetchUnread()
}

async function markRead(n: NotificationItem) {
  if (n.read) return
  await http.post(`/notifications/${n.id}/read`)
  n.read = true
  fetchUnread()
}

async function readAll() {
  await http.post('/notifications/read-all')
  list.value.forEach((n) => (n.read = true))
  unreadCount.value = 0
}

let timer: number | undefined
onMounted(() => {
  fetchUnread()
  timer = window.setInterval(fetchUnread, 30000)
})
onBeforeUnmount(() => window.clearInterval(timer))
</script>

<template>
  <el-popover v-model:visible="popVisible" placement="bottom" :width="360" trigger="click">
    <template #reference>
      <el-badge :value="unreadCount" :hidden="!unreadCount" class="bell-badge">
        <el-icon :size="18" class="bell" @click="openPanel"><Bell /></el-icon>
      </el-badge>
    </template>
    <div class="notif-panel">
      <div class="notif-head">
        <span>通知</span>
        <el-button link type="primary" size="small" @click="readAll">全部已读</el-button>
      </div>
      <el-empty v-if="!list.length" description="暂无通知" :image-size="60" />
      <div v-else class="notif-list">
        <div
          v-for="n in list"
          :key="n.id"
          class="notif-item"
          :class="{ unread: !n.read }"
          @click="markRead(n)"
        >
          <div class="notif-title">{{ n.title }}</div>
          <div v-if="n.content" class="notif-content">{{ n.content }}</div>
          <div class="notif-time">{{ n.createdAt.slice(0, 16).replace('T', ' ') }}</div>
        </div>
      </div>
    </div>
  </el-popover>
</template>

<style scoped>
.bell {
  cursor: pointer;
  color: #606266;
}
.bell:hover {
  color: #409eff;
}
.notif-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
  font-weight: 600;
}
.notif-list {
  max-height: 360px;
  overflow-y: auto;
}
.notif-item {
  padding: 8px 4px;
  border-bottom: 1px solid #f0f0f0;
  cursor: pointer;
}
.notif-item.unread {
  background: #ecf5ff;
}
.notif-title {
  font-size: 14px;
  color: #303133;
}
.notif-content {
  font-size: 13px;
  color: #606266;
  margin-top: 2px;
}
.notif-time {
  font-size: 12px;
  color: #909399;
  margin-top: 2px;
}
</style>
