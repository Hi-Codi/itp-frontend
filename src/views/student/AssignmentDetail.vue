<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import http from '@/api/http'

interface AssignProblem {
  id: number
  title: string
  difficulty: string
  timeLimit: number
  memoryLimit: number
}

interface Assignment {
  id: number
  title: string
  description: string
  startTime: string
  endTime: string
  problems: AssignProblem[]
  myScores: Record<number, number>
  myTotalScore: number
}

const route = useRoute()
const router = useRouter()
const id = Number(route.params.id)
const loading = ref(false)
const assignment = ref<Assignment | null>(null)

onMounted(async () => {
  loading.value = true
  try {
    const data = await http.get<Assignment>(`/assignments/${id}`)
    assignment.value = data
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div v-loading="loading">
    <el-card v-if="assignment" shadow="never">
      <div class="head">
        <h2>{{ assignment.title }}</h2>
        <div class="total">
          我的总分：<b>{{ assignment.myTotalScore }}</b>
        </div>
      </div>
      <p class="desc">{{ assignment.description }}</p>
      <p class="time">起止：{{ assignment.startTime }} ~ {{ assignment.endTime }}</p>

      <el-table :data="assignment.problems">
        <el-table-column prop="id" label="编号" width="80" />
        <el-table-column label="题目" min-width="220">
          <template #default="{ row }">
            <el-link type="primary" @click="router.push(`/student/problems/${row.id}`)">
              {{ row.title }}
            </el-link>
          </template>
        </el-table-column>
        <el-table-column prop="difficulty" label="难度" width="100" />
        <el-table-column label="我的得分" width="120">
          <template #default="{ row }">
            <el-tag :type="(assignment.myScores[row.id] ?? 0) > 0 ? 'success' : 'info'">
              {{ assignment.myScores[row.id] ?? 0 }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="120">
          <template #default="{ row }">
            <el-button
              size="small"
              type="primary"
              @click="router.push(`/student/problems/${row.id}`)"
            >
              去做题
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<style scoped>
.head {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.total {
  color: #606266;
}
.total b {
  color: #409eff;
  font-size: 20px;
}
.desc {
  color: #606266;
}
.time {
  color: #909399;
  font-size: 13px;
}
</style>
