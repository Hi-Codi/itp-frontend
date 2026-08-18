<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'

import http from '@/api/http'
import { downloadCsv } from '@/utils/csv'
import MarkdownRenderer from '@/components/MarkdownRenderer.vue'
import { languageLabel } from '@/utils/language'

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
  loadClassCompare()
  loadClassOptions()
  loadGrouping()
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

interface ArchiveData {
  user: {
    id: number
    username: string
    name: string
    email: string
    classId: number | null
    createdAt: string
  }
  stats: { submissions: number; accepted: number; solvedProblems: number }
  recent: { problemId: number; status: string; score: number; submittedAt: string }[]
}

async function exportArchive() {
  if (!selectedId.value) return
  const data = await http.get<ArchiveData>(`/stats/student/${selectedId.value}/archive`)
  const rows: (string | number)[][] = [
    ['学号', data.user.id],
    ['用户名', data.user.username],
    ['姓名', data.user.name],
    ['邮箱', data.user.email],
    ['班级ID', data.user.classId ?? ''],
    ['总提交', data.stats.submissions],
    ['通过提交', data.stats.accepted],
    ['已通过题目', data.stats.solvedProblems],
    [],
    ['题目ID', '状态', '得分', '提交时间'],
    ...data.recent.map((r) => [r.problemId, r.status, r.score, r.submittedAt]),
  ]
  downloadCsv(`学生档案-${data.user.username}.csv`, rows)
  ElMessage.success('档案已导出')
}

interface ClassCompare {
  id: number
  name: string
  studentCount: number
  submissionCount: number
  acCount: number
}
const classCompare = ref<ClassCompare[]>([])

async function loadClassCompare() {
  try {
    classCompare.value = await http.get<ClassCompare[]>('/stats/classes/compare')
  } catch {
    classCompare.value = []
  }
}

// ---- 学生分层分组（A/B/C） ----
interface GroupStudent {
  id: number
  username: string
  name: string
  classId: number | null
  submissions: number
  accepted: number
  solvedProblems: number
  group: 'A' | 'B' | 'C'
}
const grouping = ref<{
  students: GroupStudent[]
  summary: Record<'A' | 'B' | 'C', number>
  thresholds: { A: number; B: number }
} | null>(null)
const groupingLoading = ref(false)

async function loadGrouping() {
  groupingLoading.value = true
  try {
    grouping.value = await http.get('/stats/grouping')
  } catch {
    grouping.value = null
  } finally {
    groupingLoading.value = false
  }
}

// ---- AI 智能分析 ----
const aiVisible = ref(false)
const aiLoading = ref(false)
const aiContent = ref('')
const aiTitle = ref('')
const classOptions = ref<{ id: number; name: string }[]>([])
const selectedClassId = ref<number | null>(null)
const classDialog = ref(false)

async function loadClassOptions() {
  try {
    classOptions.value = await http.get<{ id: number; name: string }[]>('/classes')
  } catch {
    classOptions.value = []
  }
}

async function openAi(title: string, url: string, payload: Record<string, unknown>) {
  aiTitle.value = title
  aiContent.value = ''
  aiVisible.value = true
  aiLoading.value = true
  try {
    const data = await http.post<{ content: string }>(url, payload)
    aiContent.value = data.content
  } catch (e: any) {
    ElMessage.error(e?.message || 'AI 服务暂不可用')
  } finally {
    aiLoading.value = false
  }
}

function aiClassReport() {
  if (!selectedClassId.value) return ElMessage.warning('请选择班级')
  openAi('AI 班级学情报告', '/ai/class-report', { classId: selectedClassId.value })
  classDialog.value = false
}

function aiStudentAlert() {
  if (!selectedId.value) return ElMessage.warning('请先选择学生')
  openAi('AI 学生预警', '/ai/student-alert', { studentId: selectedId.value })
}

function aiProblemAnalysis() {
  if (!selectedProblemId.value) return ElMessage.warning('请先选择题目')
  openAi('AI 单题学情分析', '/ai/problem-analysis', { problemId: selectedProblemId.value })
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
      <el-button :disabled="!selectedId" @click="exportArchive">导出档案 CSV</el-button>
      <el-button :disabled="!selectedId" @click="aiStudentAlert">AI 预警</el-button>
      <el-button type="primary" plain @click="classDialog = true">AI 班级报告</el-button>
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
            {{ languageLabel(row.language) }}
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
      <el-button :disabled="!selectedProblemId" @click="aiProblemAnalysis">AI 分析</el-button>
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

    <el-divider content-position="left">班级横向对比</el-divider>
    <el-button size="small" style="margin-bottom: 12px" @click="loadClassCompare">
      刷新班级对比
    </el-button>
    <el-table v-if="classCompare.length" :data="classCompare" size="small">
      <el-table-column prop="name" label="班级" min-width="160" />
      <el-table-column prop="studentCount" label="学生数" width="100" />
      <el-table-column prop="submissionCount" label="总提交" width="100" />
      <el-table-column prop="acCount" label="AC 学生数" width="110" />
      <el-table-column label="AC 率" width="120">
        <template #default="{ row }">
          <el-tag
            :type="
              (row.acCount / Math.max(row.studentCount, 1)) * 100 >= 50 ? 'success' : 'warning'
            "
            size="small"
          >
            {{ ((row.acCount / Math.max(row.studentCount, 1)) * 100).toFixed(1) }}%
          </el-tag>
        </template>
      </el-table-column>
    </el-table>
    <el-empty
      v-else-if="!classCompare.length"
      description="暂无班级数据（教师仅统计所带班级）"
      :image-size="60"
    />

    <el-divider content-position="left">学生分层分组</el-divider>
    <el-button
      size="small"
      style="margin-bottom: 12px"
      :loading="groupingLoading"
      @click="loadGrouping"
    >
      刷新分组
    </el-button>
    <el-row v-if="grouping" :gutter="16" class="cards">
      <el-col :span="8">
        <div class="stat">
          <div class="num success">{{ grouping.summary.A }}</div>
          <div class="label">A 组 · 优秀（通过 ≥ {{ grouping.thresholds.A }} 题）</div>
        </div>
      </el-col>
      <el-col :span="8">
        <div class="stat">
          <div class="num warning">{{ grouping.summary.B }}</div>
          <div class="label">B 组 · 良好（通过 ≥ {{ grouping.thresholds.B }} 题）</div>
        </div>
      </el-col>
      <el-col :span="8">
        <div class="stat">
          <div class="num danger">{{ grouping.summary.C }}</div>
          <div class="label">C 组 · 待加强（其余）</div>
        </div>
      </el-col>
    </el-row>
    <el-table
      v-if="grouping && grouping.students.length"
      :data="grouping.students"
      size="small"
      style="margin-top: 12px"
    >
      <el-table-column prop="username" label="用户名" min-width="120" />
      <el-table-column prop="name" label="姓名" min-width="100" />
      <el-table-column prop="submissions" label="总提交" width="90" />
      <el-table-column prop="solvedProblems" label="通过题目" width="100" />
      <el-table-column label="层级" width="90">
        <template #default="{ row }">
          <el-tag
            :type="row.group === 'A' ? 'success' : row.group === 'B' ? 'warning' : 'danger'"
            size="small"
          >
            {{ row.group }} 组
          </el-tag>
        </template>
      </el-table-column>
    </el-table>
    <el-empty
      v-else-if="grouping && !grouping.students.length"
      description="暂无学生数据"
      :image-size="60"
    />

    <el-dialog v-model="classDialog" title="选择班级" width="420px">
      <el-select v-model="selectedClassId" placeholder="选择班级" style="width: 100%">
        <el-option v-for="c in classOptions" :key="c.id" :label="c.name" :value="c.id" />
      </el-select>
      <template #footer>
        <el-button @click="classDialog = false">取消</el-button>
        <el-button type="primary" @click="aiClassReport">生成报告</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="aiVisible" :title="aiTitle" width="780px" top="6vh">
      <div v-loading="aiLoading" class="ai-body">
        <MarkdownRenderer v-if="aiContent" :content="aiContent" />
        <el-empty v-else description="AI 正在思考，请稍候..." :image-size="60" />
      </div>
    </el-dialog>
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
.num.warning {
  color: #e6a23c;
}
.num.danger {
  color: #f56c6c;
}
.label {
  color: #909399;
  margin-top: 4px;
}
.ai-body {
  min-height: 240px;
  max-height: 56vh;
  overflow-y: auto;
}
</style>
