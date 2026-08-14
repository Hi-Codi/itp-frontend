<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'

import http from '@/api/http'
import CodeEditor from '@/components/CodeEditor.vue'

interface JudgeItem {
  caseId: number
  status: string
  timeMs: number
  memoryKb: number
  input?: string
  expected?: string
  actual?: string
  detail?: string
}

interface Submission {
  id: number
  problemId: number
  problemTitle: string
  username: string
  language: string
  code: string
  status: string
  score: number
  timeUsed: number
  memoryUsed: number
  judgeDetail: JudgeItem[]
  submittedAt: string
}

const route = useRoute()
const id = Number(route.params.id)
const loading = ref(false)
const sub = ref<Submission | null>(null)
let timer: number | null = null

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

const detailStatusMap: Record<
  string,
  { label: string; type: 'info' | 'warning' | 'success' | 'danger' }
> = {
  accepted: { label: '通过', type: 'success' },
  wrong_answer: { label: '答案错误', type: 'danger' },
  time_limit_exceeded: { label: '超时', type: 'danger' },
  memory_limit_exceeded: { label: '超内存', type: 'danger' },
  runtime_error: { label: '运行错误', type: 'danger' },
  compile_error: { label: '编译错误', type: 'danger' },
}

async function fetchDetail() {
  const data = await http.get<Submission>(`/submissions/${id}`)
  sub.value = data
  if (data.status === 'pending' || data.status === 'judging') {
    timer = window.setTimeout(fetchDetail, 2000)
  }
}

onMounted(async () => {
  loading.value = true
  try {
    await fetchDetail()
  } finally {
    loading.value = false
  }
})

onBeforeUnmount(() => {
  if (timer) window.clearTimeout(timer)
})
</script>

<template>
  <div v-loading="loading">
    <el-card v-if="sub" shadow="never">
      <template #header>
        <div class="head">
          <span class="title">提交 #{{ sub.id }}</span>
          <el-tag :type="statusMap[sub.status]?.type" size="large">
            {{ statusMap[sub.status]?.label || sub.status }}
          </el-tag>
          <span class="score">得分 {{ sub.score }}</span>
          <span class="meta">耗时 {{ sub.timeUsed }}ms · 内存 {{ sub.memoryUsed }}KB</span>
        </div>
      </template>

      <div class="info">
        <el-link type="primary" @click="$router.push(`/student/problems/${sub.problemId}`)">
          {{ sub.problemId }}. {{ sub.problemTitle }}
        </el-link>
        <span>语言：{{ sub.language === 'cpp' ? 'C++' : 'Python' }}</span>
        <span>提交人：{{ sub.username }}</span>
        <span>时间：{{ sub.submittedAt }}</span>
      </div>

      <h4>评测详情</h4>
      <el-table v-if="sub.judgeDetail?.length" :data="sub.judgeDetail" size="small">
        <el-table-column prop="caseId" label="用例" width="80" />
        <el-table-column label="结果" width="130">
          <template #default="{ row }">
            <el-tag :type="detailStatusMap[row.status]?.type" size="small">
              {{ detailStatusMap[row.status]?.label || row.status }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="timeMs" label="耗时(ms)" width="100" />
        <el-table-column prop="memoryKb" label="内存(KB)" width="110" />
        <el-table-column prop="detail" label="说明" min-width="160" show-overflow-tooltip />
      </el-table>

      <h4>源代码</h4>
      <div class="code-box">
        <CodeEditor :model-value="sub.code" :language="sub.language" readonly />
      </div>
    </el-card>
  </div>
</template>

<style scoped>
.head {
  display: flex;
  align-items: center;
  gap: 16px;
}
.title {
  font-size: 18px;
  font-weight: 600;
}
.score {
  color: #409eff;
  font-weight: 600;
}
.meta {
  color: #909399;
  font-size: 13px;
}
.info {
  display: flex;
  gap: 24px;
  flex-wrap: wrap;
  color: #606266;
  margin-bottom: 8px;
}
.code-box {
  height: 420px;
}
</style>
