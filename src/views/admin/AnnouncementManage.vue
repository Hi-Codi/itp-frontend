<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'

import http from '@/api/http'

interface Announcement {
  id: number
  title: string
  content: string
  createdAt: string
  recipients: number
}

const list = ref<Announcement[]>([])
const loading = ref(false)
const sending = ref(false)
const form = ref({ title: '', content: '' })

async function load() {
  loading.value = true
  try {
    list.value = await http.get<Announcement[]>('/notifications/announcements')
  } finally {
    loading.value = false
  }
}

async function publish() {
  if (!form.value.title.trim()) return ElMessage.warning('请输入公告标题')
  if (!form.value.content.trim()) return ElMessage.warning('请输入公告内容')
  sending.value = true
  try {
    const data = await http.post<{ sent: number }>('/notifications/broadcast', form.value)
    ElMessage.success(`公告已发送给 ${data.sent} 位用户`)
    form.value = { title: '', content: '' }
    load()
  } finally {
    sending.value = false
  }
}

async function remove(row: Announcement) {
  await ElMessageBox.confirm(
    `确定删除公告「${row.title}」？将同时删除所有用户的该公告记录。`,
    '删除确认',
    { type: 'warning' },
  )
  await http.delete(`/notifications/announcements/${row.id}`)
  ElMessage.success('公告已删除')
  load()
}

onMounted(load)
</script>

<template>
  <div>
    <el-card shadow="never">
      <template #header>发布公告</template>
      <el-form label-width="70px" style="max-width: 640px">
        <el-form-item label="标题">
          <el-input v-model="form.title" placeholder="公告标题" maxlength="100" />
        </el-form-item>
        <el-form-item label="内容">
          <el-input v-model="form.content" type="textarea" :rows="3" placeholder="公告内容" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :loading="sending" @click="publish"> 发送给全部用户 </el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card shadow="never" style="margin-top: 16px">
      <template #header>
        <div class="head">
          <span>历史公告</span>
          <el-button size="small" @click="load">刷新</el-button>
        </div>
      </template>
      <el-table :data="list" v-loading="loading">
        <el-table-column prop="title" label="标题" min-width="180" />
        <el-table-column prop="content" label="内容" min-width="240" show-overflow-tooltip />
        <el-table-column prop="recipients" label="接收人数" width="100" />
        <el-table-column prop="createdAt" label="发布时间" width="180" />
        <el-table-column label="操作" width="100">
          <template #default="{ row }">
            <el-button type="danger" link @click="remove(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<style scoped>
.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
</style>
