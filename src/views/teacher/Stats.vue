<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

import http from '@/api/http'

interface StudentOption {
  id: number
  username: string
  name: string
  classId: number | null
}

interface StudentStats {
  submissions: number
  accepted: number
  solvedProblems: number
}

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
const students = ref<StudentOption[]>([])
const selectedId = ref<number | null>(null)
const stats = ref<StudentStats | null>(null)
const submissions = ref<Submission[]>([])

interface ProblemStats {
  totalStudents: number | null
  submittedCount: number
  acCount: number
  statusCount: Record<string, number>
}
const problemOptions = ref<{ id: number; title: string }[]>([])
const selectedProblemId = ref<number | null>(null)
const problemStats = ref<ProblemStats | null>(null)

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

async function loadProblemOptions() {
  const data = await http.get<{ id: number; title: string }[]>('/problems/my')
  problemOptions.value = Array.isArray(data) ? data : []
}

async function queryProblem(id: number) {
  selectedProblemId.value = id
  const data = await http.get<ProblemStats>(`/stats/problem/${id}`)
  problemStats.value = data
}

onMounted(async () => {
  try {
    const data = await http.get<StudentOption[]>('/stats/students')
    students.value = data
  } catch {
    students.value = []
  }
  loadProblemOptions()
})

async function onSelect(id: number) {
  selectedId.value = id
  loading.value = true
  try {
    const [s, subs] = await Promise.all([
      http.get<StudentStats>(`/stats/student/${id}`),
      http.get<Submission[]>(`/stats/student/${id}/submissions`),
    ])
    stats.value = s
    submissions.value = subs
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <el-card shadow="never">
    <div class="search">
      <el-select
        v-model="selectedId"
        filterable
        placeholder="选择学生（仅限所带班级的学生）"
        style="width: 280px"
      >
        <el-option
          v-for="s in students"
          :key="s.id"
          :label="s.name ? `${s.name}（${s.username}）` : s.username"
          :value="s.id"
        />
      </el-select>
      <el-button type="primary" :disabled="!selectedId" @click="onSelect(selectedId!)">
        查看统计
      </el-button>
    </div>

    <template v-if="stats">
      <el-row :gutter="16" class="cards">
        <el-col :span="8">
          <div class="stat">
            <div class="num">{{ stats.submissions }}</div>
            <div class="label">总提交</div>
          </div>
        </el-col>
        <el-col :span="8">
          <div class="stat">
            <div class="num success">{{ stats.accepted }}</div>
            <div class="label">通过提交</div>
          </div>
        </el-col>
        <el-col :span="8">
          <div class="stat">
            <div class="num primary">{{ stats.solvedProblems }}</div>
            <div class="label">已通过题目</div>
          </div>
        </el-col>
      </el-row>

      <el-divider content-position="left">提交记录</el-divider>
      <el-table :data="submissions" v-loading="loading">
        <el-table-column prop="id" label="编号" width="90" />
        <el-table-column label="题目" min-width="200">
          <template #default="{ row }">
            <el-link type="primary" @click="router.push(`/student/problems/${row.problemId}`)">
              {{ row.problemTitle }}
            </el-link>
          </template>
        </el-table-column>
        <el-table-column label="语言" width="100">
          <template #default="{ row }">
            {{ row.language === 'cpp' ? 'C++' : 'Python' }}
          </template>
        </el-table-column>
        <el-table-column label="状态" width="120">
          <template #default="{ row }">
            <el-tag :type="statusMap[row.status]?.type">
              {{ statusMap[row.status]?.label || row.status }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="score" label="得分" width="90" />
        <el-table-column prop="timeUsed" label="耗时(ms)" width="100" />
        <el-table-column prop="memoryUsed" label="内存(KB)" width="110" />
        <el-table-column prop="submittedAt" label="提交时间" width="180" />
      </el-table>
    </template>
    <el-empty v-else-if="!loading" description="请选择学生查看其做题统计与提交记录" />

    <el-divider content-position="left">单题学情</el-divider>
    <div class="search">
      <el-select
        v-model="selectedProblemId"
        filterable
        placeholder="选择题目（仅限我的题目）"
        style="width: 320px"
      >
        <el-option
          v-for="p in problemOptions"
          :key="p.id"
          :label="`${p.id}. ${p.title}`"
          :value="p.id"
        />
      </el-select>
      <el-button
        type="primary"
        :disabled="!selectedProblemId"
        @click="queryProblem(selectedProblemId!)"
      >
        查看学情
      </el-button>
    </div>
    <el-row v-if="problemStats" :gutter="16" class="cards">
      <el-col :span="6">
        <div class="stat">
          <div class="num">{{ problemStats.totalStudents ?? '—' }}</div>
          <div class="label">本班学生</div>
        </div>
      </el-col>
      <el-col :span="6">
        <div class="stat">
          <div class="num">{{ problemStats.submittedCount }}</div>
          <div class="label">已提交</div>
        </div>
      </el-col>
      <el-col :span="6">
        <div class="stat">
          <div class="num success">{{ problemStats.acCount }}</div>
          <div class="label">已通过</div>
        </div>
      </el-col>
      <el-col :span="6">
        <div class="stat">
          <div class="num primary">
            {{ Object.values(problemStats.statusCount).reduce((a, b) => a + b, 0) }}
          </div>
          <div class="label">提交记录</div>
        </div>
      </el-col>
    </el-row>
  </el-card>
</template>

<style scoped>
.search {
  display: flex;
  gap: 12px;
  align-items: center;
  margin-bottom: 24px;
}
.cards {
  margin-top: 8px;
}
.stat {
  text-align: center;
  padding: 20px 0;
  background: #f5f7fa;
  border-radius: 8px;
}
.num {
  font-size: 36px;
  font-weight: 700;
  color: #303133;
}
.num.success {
  color: #67c23a;
}
.num.primary {
  color: #409eff;
}
.label {
  color: #909399;
  margin-top: 4px;
}
</style>
