<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'

import http from '@/api/http'
import CodeEditor from '@/components/CodeEditor.vue'
import MarkdownRenderer from '@/components/MarkdownRenderer.vue'
import { languageLabel } from '@/utils/language'

interface JudgeItem {
  caseId: number
  status: string
  timeMs: number
  memoryKb: number
  isSample?: boolean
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
  judgeSource?: string
  submittedAt: string
}

const route = useRoute()
const id = Number(route.params.id)
const loading = ref(false)
const sub = ref<Submission | null>(null)
const history = ref<{ id: number; status: string; score: number; submittedAt: string }[]>([])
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
  fetchHistory(data.problemId)
  if (data.status === 'pending' || data.status === 'judging') {
    timer = window.setTimeout(fetchDetail, 2000)
  }
}

async function fetchHistory(problemId: number) {
  try {
    const data = await http.get<{
      list: { id: number; status: string; score: number; submittedAt: string }[]
    }>('/submissions', { params: { problemId, pageSize: 10 } })
    history.value = data.list
  } catch {
    history.value = []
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

// ---- AI 错因分析 / 代码点评 ----
const aiVisible = ref(false)
const aiLoading = ref(false)
const aiContent = ref('')
const aiMode = ref<'reason' | 'review'>('reason')

async function openAi(mode: 'reason' | 'review') {
  aiMode.value = mode
  aiContent.value = ''
  aiVisible.value = true
  aiLoading.value = true
  try {
    const data =
      mode === 'reason'
        ? await http.post<{ content: string }>('/ai/explain', {
            problemId: sub.value?.problemId,
            submissionId: id,
          })
        : await http.post<{ content: string }>('/ai/code-review', { submissionId: id })
    aiContent.value = data.content
  } catch (e: any) {
    ElMessage.error(e?.message || 'AI 服务暂不可用')
  } finally {
    aiLoading.value = false
  }
}

// ---- 提交代码对比 ----
interface DiffLine {
  type: 'same' | 'remove' | 'add'
  text: string
}
interface DiffData {
  current: { id: number; submittedAt: string; status: string }
  base: { id: number; submittedAt: string; status: string }
  diff: DiffLine[]
}
const diffVisible = ref(false)
const diffLoading = ref(false)
const diffData = ref<DiffData | null>(null)

async function openDiff(baseId: number) {
  diffVisible.value = true
  diffLoading.value = true
  diffData.value = null
  try {
    diffData.value = await http.get<DiffData>(`/submissions/${id}/diff`, {
      params: { base: baseId },
    })
  } catch (e: any) {
    ElMessage.error(e?.message || '获取对比失败')
  } finally {
    diffLoading.value = false
  }
}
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
          <el-button size="small" type="primary" plain @click="openAi('reason')"
            >AI 错因分析</el-button
          >
          <el-button size="small" type="success" plain @click="openAi('review')"
            >AI 代码点评</el-button
          >
        </div>
      </template>

      <div class="info">
        <el-link type="primary" @click="$router.push(`/student/problems/${sub.problemId}`)">
          {{ sub.problemId }}. {{ sub.problemTitle }}
        </el-link>
        <span>语言：{{ languageLabel(sub.language) }}</span>
        <el-tag v-if="sub.judgeSource === 'luogu'" size="small" type="warning">洛谷评测</el-tag>
        <span>提交人：{{ sub.username }}</span>
        <span>时间：{{ sub.submittedAt }}</span>
      </div>

      <div v-if="history.length" class="history">
        <h4>该题历史提交</h4>
        <div class="history-list">
          <span
            v-for="h in history"
            :key="h.id"
            class="history-item"
            :class="{ current: h.id === sub.id }"
            @click="$router.push(`/student/submissions/${h.id}`)"
          >
            #{{ h.id }}
            <el-tag :type="statusMap[h.status]?.type" size="small">
              {{ statusMap[h.status]?.label || h.status }}
            </el-tag>
            {{ h.score }} 分 · {{ h.submittedAt.slice(0, 16).replace('T', ' ') }}
            <el-button
              v-if="h.id !== sub.id"
              size="small"
              text
              type="primary"
              @click.stop="openDiff(h.id)"
            >
              对比
            </el-button>
          </span>
        </div>
      </div>

      <h4>评测详情</h4>
      <el-table v-if="sub.judgeDetail?.length" :data="sub.judgeDetail" size="small">
        <el-table-column prop="caseId" label="用例" width="80" />
        <el-table-column label="类型" width="90">
          <template #default="{ row }">
            <el-tag
              :type="row.isSample === false ? 'info' : row.isSample === true ? 'success' : 'warning'"
              size="small"
            >
              {{ row.isSample === false ? '隐藏' : row.isSample === true ? '样例' : '未知' }}
            </el-tag>
          </template>
        </el-table-column>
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

    <el-dialog
      v-model="aiVisible"
      :title="aiMode === 'reason' ? 'AI 错因分析' : 'AI 代码点评'"
      width="780px"
      top="6vh"
    >
      <div v-loading="aiLoading" class="ai-body">
        <MarkdownRenderer v-if="aiContent" :content="aiContent" />
        <el-empty v-else description="AI 正在思考，请稍候..." :image-size="60" />
      </div>
    </el-dialog>

    <el-dialog v-model="diffVisible" title="提交代码对比" width="820px" top="6vh">
      <div v-loading="diffLoading">
        <template v-if="diffData">
          <div class="diff-meta">
            <el-tag type="info" size="small">
              #{{ diffData.base.id }}（{{
                diffData.base.submittedAt.slice(0, 16).replace('T', ' ')
              }}
              · {{ diffData.base.status }}）
            </el-tag>
            <span class="diff-arrow">→</span>
            <el-tag size="small">
              #{{ diffData.current.id }}（{{
                diffData.current.submittedAt.slice(0, 16).replace('T', ' ')
              }}
              · {{ diffData.current.status }}）
            </el-tag>
          </div>
          <pre class="diff-body"><code
              v-for="(line, idx) in diffData.diff"
              :key="idx"
              :class="['diff-line', line.type]"
              >{{ line.type === 'add' ? '+' : line.type === 'remove' ? '-' : ' ' }} {{ line.text }}</code
            ></pre>
        </template>
        <el-empty v-else-if="!diffLoading" description="加载中..." :image-size="60" />
      </div>
    </el-dialog>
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
.history-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 8px;
}
.history-item {
  padding: 4px 10px;
  border: 1px solid #e4e7ed;
  border-radius: 6px;
  font-size: 13px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.history-item:hover {
  border-color: #409eff;
  color: #409eff;
}
.history-item.current {
  border-color: #409eff;
  background: #ecf5ff;
}
.code-box {
  height: 420px;
}
.ai-body {
  min-height: 240px;
  max-height: 56vh;
  overflow-y: auto;
}
.diff-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
}
.diff-arrow {
  color: #909399;
}
.diff-body {
  max-height: 60vh;
  overflow: auto;
  background: #f7f8fa;
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  padding: 8px;
  margin: 0;
  font-size: 13px;
  line-height: 1.6;
}
.diff-line {
  display: block;
  white-space: pre-wrap;
  font-family: 'JetBrains Mono', Consolas, monospace;
}
.diff-line.add {
  background: #e6ffed;
  color: #1a7f37;
}
.diff-line.remove {
  background: #ffebe9;
  color: #cf222e;
}
.diff-line.same {
  color: #24292f;
}
</style>
