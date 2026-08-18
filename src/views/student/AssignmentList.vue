<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

import http from '@/api/http'
import { deadlineOf } from '@/utils/countdown'

interface Assignment {
  id: number
  title: string
  description: string
  startTime: string
  endTime: string
}

const router = useRouter()
const list = ref<Assignment[]>([])
const loading = ref(false)

onMounted(async () => {
  loading.value = true
  try {
    const data = await http.get<Assignment[]>('/assignments')
    list.value = data
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div v-loading="loading">
    <el-empty v-if="!loading && list.length === 0" description="暂无作业" />
    <el-card
      v-for="item in list"
      :key="item.id"
      shadow="hover"
      class="assign-card"
      @click="router.push(`/student/assignments/${item.id}`)"
    >
      <div class="row">
        <div>
          <span class="title">{{ item.title }}</span>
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
          @click.stop="router.push(`/student/assignments/${item.id}`)"
        >
          进入作业
        </el-button>
      </div>
      <p class="desc">{{ item.description }}</p>
      <p class="time">
        起止：{{ item.startTime }} ~ {{ item.endTime }}
        <el-tag
          v-if="deadlineOf(item.startTime, item.endTime).urgent"
          type="danger"
          size="small"
          style="margin-left: 6px"
        >
          临近截止
        </el-tag>
      </p>
    </el-card>
  </div>
</template>

<style scoped>
.assign-card {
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
