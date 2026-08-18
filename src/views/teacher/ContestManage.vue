<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'

import http from '@/api/http'
import { useAuthStore } from '@/stores/auth'
import { downloadCsv } from '@/utils/csv'
import MarkdownRenderer from '@/components/MarkdownRenderer.vue'
import { printScoreReport } from '@/utils/print'

interface ProblemOption {
  id: number
  title: string
}

interface StudentOption {
  id: number
  username: string
  name: string
}

interface Contest {
  id: number
  title: string
  description: string
  startTime: string
  endTime: string
  isPublic: boolean
  classId: number | null
  classIds?: number[]
}

const list = ref<Contest[]>([])
const loading = ref(false)
const dialogVisible = ref(false)
const saving = ref(false)
const editingId = ref<number | null>(null)
const problemOptions = ref<ProblemOption[]>([])
const classOptions = ref<{ id: number; name: string }[]>([])
const studentOptions = ref<StudentOption[]>([])

const auth = useAuthStore()
const isAdmin = computed(() => auth.role === 'admin')

// ---- AI 批量点评 ----
interface ReviewItem {
  id: number
  username: string
  name: string
  problemTitle: string
  status: string
  score: number
  language: string
}
interface ReviewResult {
  submissionId: number
  username: string
  problemTitle: string
  status: string
  content: string
  error?: boolean
}
const reviewDialog = ref(false)
const reviewItems = ref<ReviewItem[]>([])
const reviewResults = ref<ReviewResult[]>([])
const reviewIndex = ref(0)
const reviewRunning = ref(false)
const reviewFilter = ref('all')
const reviewTargets = computed(() =>
  reviewItems.value.filter((it) =>
    reviewFilter.value === 'all' ? true : it.status !== 'accepted',
  ),
)
const reviewProgress = computed(() =>
  reviewTargets.value.length
    ? Math.round((reviewIndex.value / reviewTargets.value.length) * 100)
    : 0,
)

async function openReview(row: Contest) {
  reviewRunning.value = false
  reviewResults.value = []
  reviewIndex.value = 0
  reviewDialog.value = true
  const data = await http.get<ReviewItem[]>(`/contests/${row.id}/submissions`)
  reviewItems.value = data
  if (!data.length) ElMessage.warning('暂无提交可点评')
}

async function startReview() {
  const targets = reviewTargets.value
  if (!targets.length) {
    ElMessage.warning('没有符合筛选的提交')
    return
  }
  reviewRunning.value = true
  reviewIndex.value = 0
  reviewResults.value = []
  for (const it of targets) {
    try {
      const res = await http.post<{ content: string }>('/ai/code-review', {
        submissionId: it.id,
      })
      reviewResults.value.push({
        submissionId: it.id,
        username: it.username,
        problemTitle: it.problemTitle,
        status: it.status,
        content: res.content,
      })
    } catch (e: any) {
      reviewResults.value.push({
        submissionId: it.id,
        username: it.username,
        problemTitle: it.problemTitle,
        status: it.status,
        content: e?.message || '点评失败，请稍后重试',
        error: true,
      })
    }
    reviewIndex.value++
  }
  reviewRunning.value = false
  ElMessage.success('批量点评完成')
}

const form = reactive({
  title: '',
  description: '',
  startTime: '',
  endTime: '',
  isPublic: true,
  classIds: [] as number[],
  userIds: [] as number[],
  problemIds: [] as number[],
})

const defaultStart = () => new Date(Date.now()).toISOString().slice(0, 16)
const defaultEnd = () => new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString().slice(0, 16)

function classNames(ids?: number[]) {
  if (!ids || !ids.length) return '—'
  return ids.map((id) => classOptions.value.find((c) => c.id === id)?.name ?? `#${id}`).join('、')
}

async function fetchList() {
  loading.value = true
  try {
    const data = await http.get<Contest[]>('/contests/my')
    list.value = data
  } finally {
    loading.value = false
  }
}

async function fetchProblemOptions() {
  const data = await http.get<ProblemOption[]>('/problems/my')
  problemOptions.value = data
}

async function fetchClassOptions() {
  const data = await http.get<{ id: number; name: string }[]>('/classes')
  classOptions.value = data
}

async function fetchStudentOptions() {
  const data = await http.get<StudentOption[]>('/classes/students')
  studentOptions.value = data
}

function openCreate() {
  editingId.value = null
  Object.assign(form, {
    title: '',
    description: '',
    startTime: defaultStart(),
    endTime: defaultEnd(),
    isPublic: true,
    classIds: [],
    userIds: [],
    problemIds: [],
  })
  dialogVisible.value = true
  fetchProblemOptions()
  fetchClassOptions()
  if (isAdmin.value) fetchStudentOptions()
}

async function openEdit(row: Contest) {
  editingId.value = row.id
  const detail = await http.get<{
    title: string
    description: string
    startTime: string
    endTime: string
    isPublic: boolean
    classIds: number[]
    userIds: number[]
    problems: ProblemOption[]
  }>(`/contests/${row.id}`)
  Object.assign(form, {
    title: detail.title,
    description: detail.description,
    startTime: detail.startTime.slice(0, 16),
    endTime: detail.endTime.slice(0, 16),
    isPublic: detail.isPublic,
    classIds: detail.classIds ?? [],
    userIds: detail.userIds ?? [],
    problemIds: detail.problems.map((p) => p.id),
  })
  dialogVisible.value = true
  fetchProblemOptions()
  fetchClassOptions()
  if (isAdmin.value) fetchStudentOptions()
}

async function save() {
  if (!form.title) {
    ElMessage.warning('请填写比赛标题')
    return
  }
  saving.value = true
  try {
    const payload = {
      title: form.title,
      description: form.description,
      startTime: new Date(form.startTime).toISOString(),
      endTime: new Date(form.endTime).toISOString(),
      isPublic: form.isPublic,
      classIds: form.classIds,
      userIds: form.userIds,
    }
    let contestId = editingId.value
    if (editingId.value) {
      await http.patch(`/contests/${editingId.value}`, payload)
    } else {
      const data = await http.post<{ id: number }>('/contests', payload)
      contestId = data.id
    }
    await http.post(`/contests/${contestId}/problems`, {
      problems: form.problemIds.map((pid) => ({ problemId: pid, score: 100 })),
    })
    ElMessage.success('保存成功')
    dialogVisible.value = false
    fetchList()
  } finally {
    saving.value = false
  }
}

async function remove(row: Contest) {
  await ElMessageBox.confirm(`确定删除比赛「${row.title}」吗？`, '提示', { type: 'warning' })
  await http.delete(`/contests/${row.id}`)
  ElMessage.success('删除成功')
  fetchList()
}

async function exportScore(row: Contest) {
  const comp = await http.get<{
    submitted: { id: number; username: string; name: string; score: number }[]
    notSubmitted: { id: number; username: string; name: string }[]
    avgScore: number
    totalScore: number
  }>(`/contests/${row.id}/completion`)
  const rows: (string | number)[][] = [
    ['用户名', '姓名', '状态', '得分', '满分'],
    ...comp.submitted.map((s) => [s.username, s.name, '已交', s.score, comp.totalScore]),
    ...comp.notSubmitted.map((s) => [s.username, s.name, '未交', '', '']),
  ]
  downloadCsv(`比赛-${row.title}-成绩.csv`, rows)
}

async function viewRanking(row: Contest) {
  const [comp, data] = await Promise.all([
    http.get<{
      totalStudents: number
      submitted: { id: number; username: string; name: string; score: number }[]
      notSubmitted: { id: number; username: string; name: string }[]
      avgScore: number
      totalScore: number
    }>(`/contests/${row.id}/completion`),
    http.get<{ userId: number; totalScore: number }[]>(`/contests/${row.id}/ranking`),
  ])
  const lines = [
    `<b>参与 ${comp.totalStudents} 人 ｜ 已交 ${comp.submitted.length} ｜ 未交 ${comp.notSubmitted.length} ｜ 平均 ${comp.avgScore} / ${comp.totalScore}</b>`,
    ...(data.length
      ? [
          '--- 排名 ---',
          ...data.map((r, i) => `${i + 1}. 用户 #${r.userId} — 总分 ${r.totalScore}`),
        ]
      : ['暂无排名数据']),
    ...(comp.notSubmitted.length
      ? ['--- 未交 ---', ...comp.notSubmitted.map((s) => `${s.name || s.username}`)]
      : []),
  ]
  const summary = `参与 ${comp.totalStudents} 人 ｜ 已交 ${comp.submitted.length} ｜ 未交 ${comp.notSubmitted.length} ｜ 平均 ${comp.avgScore} / ${comp.totalScore}`
  const ranked = [...comp.submitted]
    .sort((a, b) => b.score - a.score)
    .map((s, i) => ({ rank: i + 1, name: s.name || s.username, score: s.score }))
  ElMessageBox.alert(lines.join('<br/>'), `「${row.title}」比赛情况`, {
    dangerouslyUseHTMLString: true,
    showCancelButton: true,
    cancelButtonText: '打印成绩单',
    confirmButtonText: '关闭',
    callback: (action: string) => {
      if (action === 'cancel') printScoreReport(`「${row.title}」比赛成绩单`, ranked, summary)
    },
  })
}

interface TemplateItem {
  id: number
  name: string
  problemCount: number
  problems: { id: number; title: string }[]
}
const templateDialog = ref(false)
const templates = ref<TemplateItem[]>([])
const selectedTemplate = ref<number | null>(null)

async function openTemplatePicker() {
  try {
    templates.value = await http.get<TemplateItem[]>('/templates')
  } catch {
    templates.value = []
  }
  selectedTemplate.value = null
  templateDialog.value = true
}

function applyTemplate() {
  const tpl = templates.value.find((t) => t.id === selectedTemplate.value)
  if (!tpl) return ElMessage.warning('请选择一个模板')
  form.problemIds = tpl.problems.map((p) => p.id)
  templateDialog.value = false
  ElMessage.success(`已套用模板「${tpl.name}」，共 ${tpl.problemCount} 题`)
}

// ---- AI 智能组卷 ----
const paperDialog = ref(false)
const paperLoading = ref(false)
const paperCount = ref(5)
const paperMinDiff = ref(1)
const paperMaxDiff = ref(10)
const paperTarget = ref('')
const paperNote = ref('')

function openPaper() {
  paperDialog.value = true
}

async function generatePaper() {
  paperLoading.value = true
  paperNote.value = ''
  try {
    const data = await http.post<{
      problems: { id: number; title: string; score: number }[]
      note: string
    }>('/ai/paper', {
      count: paperCount.value,
      minDiff: paperMinDiff.value,
      maxDiff: paperMaxDiff.value,
      target: paperTarget.value,
    })
    form.problemIds = data.problems.map((p) => p.id)
    paperNote.value = data.note
    ElMessage.success(`已生成 ${data.problems.length} 道题`)
  } catch (e: any) {
    ElMessage.error(e?.message || 'AI 组卷失败')
  } finally {
    paperLoading.value = false
  }
}

onMounted(() => {
  fetchList()
  fetchClassOptions()
})
</script>

<template>
  <el-card shadow="never">
    <div class="toolbar">
      <el-button type="primary" @click="openCreate">新建比赛</el-button>
    </div>
    <el-table :data="list" v-loading="loading">
      <el-table-column prop="id" label="编号" width="80" />
      <el-table-column prop="title" label="标题" min-width="180" />
      <el-table-column label="分配班级" min-width="140">
        <template #default="{ row }">
          {{ classNames(row.classIds ?? (row.classId ? [row.classId] : [])) }}
        </template>
      </el-table-column>
      <el-table-column prop="startTime" label="开始时间" width="170" />
      <el-table-column prop="endTime" label="结束时间" width="170" />
      <el-table-column label="公开" width="90">
        <template #default="{ row }">
          <el-tag :type="row.isPublic ? 'success' : 'info'" size="small">
            {{ row.isPublic ? '是' : '否' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="340" fixed="right">
        <template #default="{ row }">
          <el-button size="small" @click="openEdit(row)">编辑</el-button>
          <el-button size="small" type="success" plain @click="viewRanking(row)">排名</el-button>
          <el-button size="small" type="warning" plain @click="exportScore(row)">导出</el-button>
          <el-button size="small" type="primary" plain @click="openReview(row)">AI 点评</el-button>
          <el-button size="small" type="danger" plain @click="remove(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog v-model="dialogVisible" :title="editingId ? '编辑比赛' : '新建比赛'" width="600px">
      <el-form :model="form" label-width="90px">
        <el-form-item label="标题">
          <el-input v-model="form.title" />
        </el-form-item>
        <el-form-item label="说明">
          <el-input v-model="form.description" type="textarea" :rows="2" />
        </el-form-item>
        <el-form-item label="开始时间">
          <el-date-picker
            v-model="form.startTime"
            type="datetime"
            value-format="YYYY-MM-DDTHH:mm"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="结束时间">
          <el-date-picker
            v-model="form.endTime"
            type="datetime"
            value-format="YYYY-MM-DDTHH:mm"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="是否公开">
          <el-switch v-model="form.isPublic" />
        </el-form-item>
        <el-form-item label="分配班级">
          <el-select
            v-model="form.classIds"
            multiple
            clearable
            filterable
            placeholder="选择班级（可多选）"
            style="width: 100%"
          >
            <el-option v-for="c in classOptions" :key="c.id" :label="c.name" :value="c.id" />
          </el-select>
        </el-form-item>
        <el-form-item v-if="isAdmin" label="单独分配学生">
          <el-select
            v-model="form.userIds"
            multiple
            clearable
            filterable
            placeholder="选择学生（可多选，可不选）"
            style="width: 100%"
          >
            <el-option
              v-for="s in studentOptions"
              :key="s.id"
              :label="s.name ? `${s.name}（${s.username}）` : s.username"
              :value="s.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="包含题目">
          <div style="display: flex; gap: 8px; width: 100%">
            <el-select v-model="form.problemIds" multiple filterable style="flex: 1">
              <el-option
                v-for="p in problemOptions"
                :key="p.id"
                :label="`${p.id}. ${p.title}`"
                :value="p.id"
              />
            </el-select>
            <el-button @click="openTemplatePicker">从模板加载</el-button>
            <el-button type="primary" plain @click="openPaper">AI 组卷</el-button>
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="save">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="templateDialog" title="从题组模板加载" width="520px">
      <el-select v-model="selectedTemplate" placeholder="选择模板" style="width: 100%">
        <el-option
          v-for="t in templates"
          :key="t.id"
          :label="`${t.name}（${t.problemCount} 题）`"
          :value="t.id"
        />
      </el-select>
      <template #footer>
        <el-button @click="templateDialog = false">取消</el-button>
        <el-button type="primary" @click="applyTemplate">套用</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="paperDialog" title="AI 智能组卷" width="520px">
      <el-form label-width="90px">
        <el-form-item label="题目数量">
          <el-input-number v-model="paperCount" :min="1" :max="20" />
        </el-form-item>
        <el-form-item label="难度范围">
          <div style="display: flex; align-items: center; gap: 8px">
            <el-input-number v-model="paperMinDiff" :min="1" :max="10" />
            <span>~</span>
            <el-input-number v-model="paperMaxDiff" :min="1" :max="10" />
          </div>
        </el-form-item>
        <el-form-item label="目标说明">
          <el-input v-model="paperTarget" placeholder="如：入门练习 / 竞赛冲刺 / 考前复习" />
        </el-form-item>
        <el-form-item v-if="paperNote">
          <el-alert type="success" :title="paperNote" :closable="false" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="paperDialog = false">取消</el-button>
        <el-button type="primary" :loading="paperLoading" @click="generatePaper">
          生成试卷
        </el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="reviewDialog" title="🤖 AI 批量点评" width="720px">
      <div v-if="reviewItems.length" class="review-bar">
        <span>共 {{ reviewItems.length }} 条提交</span>
        <el-radio-group v-model="reviewFilter" size="small">
          <el-radio-button value="all">全部</el-radio-button>
          <el-radio-button value="wrong">仅非 AC</el-radio-button>
        </el-radio-group>
        <el-button type="primary" :loading="reviewRunning" @click="startReview">
          {{ reviewRunning ? `点评中 ${reviewIndex}/${reviewTargets.length}` : '开始批量点评' }}
        </el-button>
      </div>
      <el-progress
        v-if="reviewRunning"
        :percentage="reviewProgress"
        :stroke-width="14"
        style="margin: 12px 0"
      />
      <el-empty
        v-if="!reviewRunning && !reviewResults.length && reviewItems.length"
        description="点击「开始批量点评」逐条生成 AI 点评"
      />
      <el-collapse v-if="reviewResults.length">
        <el-collapse-item
          v-for="r in reviewResults"
          :key="r.submissionId"
          :title="`${r.username} · ${r.problemTitle} · ${r.status}`"
        >
          <el-alert v-if="r.error" type="error" :title="r.content" :closable="false" />
          <MarkdownRenderer v-else :content="r.content" />
        </el-collapse-item>
      </el-collapse>
    </el-dialog>
  </el-card>
</template>

<style scoped>
.toolbar {
  margin-bottom: 16px;
}
.review-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 4px;
}
</style>
