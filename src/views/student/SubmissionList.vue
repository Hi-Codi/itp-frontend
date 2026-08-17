<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

import http from '@/api/http'
import { languageLabel } from '@/utils/language'

interface Submission {
  id: number
  problemId: number
  problemTitle: string
  language: string
  status: string
  score: number
  timeUsed: number
  memoryUsed: number
  submittedAt: string
}

const router = useRouter()
const loading = ref(false)
const list = ref<Submission[]>([])

const statusMap: Record<
  string,
  { label: string; type: 'info' | 'warning' | 'success' | 'danger' }
> = {
  pending: { label: '等待评测', type: 'info' },
  judging: { label: '评测中', type: 'warning' },
  accepted: { label: '通过', type: 'success' },
  wrong_answer: { label: '答案错误', type: 'danger' },
  compile_error: { label: '编译错误', type: 'danger' },
  time_limit_exceeded: { label: '超时', type: 'danger' },
  memory_limit_exceeded: { label: '超内存', type: 'danger' },
  runtime_error: { label: '运行错误', type: 'danger' },
  partial: { label: '部分正确', type: 'warning' },
}

onMounted(async () => {
  loading.value = true
  try {
    const data = await http.get<Submission[]>('/submissions/mine')
    list.value = data
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <el-card shadow="never">
    <el-table :data="list" v-loading="loading">
      <el-table-column prop="id" label="编号" width="90" />
      <el-table-column label="题目" min-width="200">
        <template #default="{ row }">
          <el-link type="primary" @click="router.push(`/student/problems/${row.problemId}`)">
            {{ row.problemTitle }}
          </el-link>
        </template>
      </el-table-column>
      <el-table-column label="语言" width="100">
        <template #default="{ row }">{{ languageLabel(row.language) }}</template>
      </el-table-column>
      <el-table-column label="状态" width="120">
        <template #default="{ row }">
          <el-tag :type="statusMap[row.status]?.type">{{
            statusMap[row.status]?.label || row.status
          }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="score" label="得分" width="90" />
      <el-table-column prop="timeUsed" label="耗时(ms)" width="100" />
      <el-table-column prop="memoryUsed" label="内存(KB)" width="110" />
      <el-table-column prop="submittedAt" label="提交时间" width="180" />
      <el-table-column label="操作" width="100">
        <template #default="{ row }">
          <el-button
            size="small"
            type="primary"
            link
            @click="router.push(`/student/submissions/${row.id}`)"
          >
            查看
          </el-button>
        </template>
      </el-table-column>
    </el-table>
  </el-card>
</template>
