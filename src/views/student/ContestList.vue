<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

import http from '@/api/http'
import { deadlineOf } from '@/utils/countdown'

interface Contest {
  id: number
  title: string
  description: string
  startTime: string
  endTime: string
  isPublic: boolean
}

const router = useRouter()
const list = ref<Contest[]>([])
const loading = ref(false)

function statusOf(c: Contest) {
  const now = Date.now()
  const start = new Date(c.startTime).getTime()
  const end = new Date(c.endTime).getTime()
  if (now < start) return { label: '未开始', type: 'info' as const }
  if (now > end) return { label: '已结束', type: 'danger' as const }
  return { label: '进行中', type: 'success' as const }
}

onMounted(async () => {
  loading.value = true
  try {
    const data = await http.get<Contest[]>('/contests')
    list.value = data
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div v-loading="loading">
    <el-empty v-if="!loading && list.length === 0" description="暂无比赛" />
    <el-card
      v-for="item in list"
      :key="item.id"
      shadow="hover"
      class="contest-card"
      @click="router.push(`/student/contests/${item.id}`)"
    >
      <div class="row">
        <div>
          <span class="title">{{ item.title }}</span>
          <el-tag :type="statusOf(item).type" size="small" style="margin-left: 8px">
            {{ statusOf(item).label }}
          </el-tag>
          <el-tag
            :type="deadlineOf(item.startTime, item.endTime).type"
            size="small"
            style="margin-left: 8px"
          >
            {{ deadlineOf(item.startTime, item.endTime).label }}
          </el-tag>
        </div>
        <el-button
          type="primary"
          size="small"
          @click.stop="router.push(`/student/contests/${item.id}`)"
        >
          进入比赛
        </el-button>
      </div>
      <p class="desc">{{ item.description }}</p>
      <p class="time">时间：{{ item.startTime }} ~ {{ item.endTime }}</p>
    </el-card>
  </div>
</template>

<style scoped>
.contest-card {
  margin-bottom: 16px;
  cursor: pointer;
}
.row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.title {
  font-size: 16px;
  font-weight: 600;
}
.desc {
  color: #606266;
  margin: 8px 0;
}
.time {
  color: #909399;
  font-size: 13px;
  margin: 0;
}
</style>
