<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useRouter } from 'vue-router'

import http from '@/api/http'

interface ProblemOption {
  id: number
  title: string
}

interface Assignment {
  id: number
  title: string
  description: string
  startTime: string
  endTime: string
  classId: number | null
}

const router = useRouter()
const list = ref<Assignment[]>([])
const loading = ref(false)
const dialogVisible = ref(false)
const saving = ref(false)
const problemOptions = ref<ProblemOption[]>([])
const classOptions = ref<{ id: number; name: string }[]>([])
const editingId = ref<number | null>(null)

const form = reactive({
  title: '',
  description: '',
  startTime: '',
  endTime: '',
  classId: null as number | null,
  problemIds: [] as number[],
})

const defaultStart = () => new Date(Date.now()).toISOString().slice(0, 16)
const defaultEnd = () => new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString().slice(0, 16)

async function fetchList() {
  loading.value = true
  try {
    const data = await http.get<Assignment[]>('/assignments/my')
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

function openCreate() {
  editingId.value = null
  Object.assign(form, {
    title: '',
    description: '',
    startTime: defaultStart(),
    endTime: defaultEnd(),
    classId: null,
    problemIds: [],
  })
  dialogVisible.value = true
  fetchProblemOptions()
  fetchClassOptions()
}

async function openEdit(row: Assignment) {
  editingId.value = row.id
  const detail = await http.get<{
    title: string
    description: string
    startTime: string
    endTime: string
    classId: number | null
    problems: ProblemOption[]
  }>(`/assignments/${row.id}`)
  Object.assign(form, {
    title: detail.title,
    description: detail.description,
    startTime: detail.startTime.slice(0, 16),
    endTime: detail.endTime.slice(0, 16),
    classId: detail.classId,
    problemIds: detail.problems.map((p) => p.id),
  })
  dialogVisible.value = true
  fetchProblemOptions()
  fetchClassOptions()
}

async function save() {
  if (!form.title) {
    ElMessage.warning('请填写作业标题')
    return
  }
  saving.value = true
  try {
    const payload = {
      title: form.title,
      description: form.description,
      startTime: new Date(form.startTime).toISOString(),
      endTime: new Date(form.endTime).toISOString(),
      classId: form.classId,
    }
    let assignmentId = editingId.value
    if (editingId.value) {
      await http.patch(`/assignments/${editingId.value}`, payload)
    } else {
      const data = await http.post<{ id: number }>('/assignments', payload)
      assignmentId = data.id
    }
    await http.post(`/assignments/${assignmentId}/problems`, { problemIds: form.problemIds })
    ElMessage.success('保存成功')
    dialogVisible.value = false
    fetchList()
  } finally {
    saving.value = false
  }
}

async function remove(row: Assignment) {
  await ElMessageBox.confirm(`确定删除作业「${row.title}」吗？`, '提示', { type: 'warning' })
  await http.delete(`/assignments/${row.id}`)
  ElMessage.success('删除成功')
  fetchList()
}

async function viewScoreboard(row: Assignment) {
  const data = await http.get<{
    problemCount: number
    scoreboard: { userId: number; totalScore: number; scores: Record<string, number> }[]
  }>(`/assignments/${row.id}/scoreboard`)
  ElMessageBox.alert(
    data.scoreboard.length
      ? data.scoreboard
          .map(
            (s, i) =>
              `${i + 1}. 用户 #${s.userId} — 总分 ${s.totalScore} / ${data.problemCount * 100}`,
          )
          .join('<br/>')
      : '暂无学生提交',
    `「${row.title}」成绩`,
    { dangerouslyUseHTMLString: true },
  )
}

onMounted(fetchList)
</script>

<template>
  <el-card shadow="never">
    <div class="toolbar">
      <el-button type="primary" @click="openCreate">新建作业</el-button>
    </div>
    <el-table :data="list" v-loading="loading">
      <el-table-column prop="id" label="编号" width="80" />
      <el-table-column prop="title" label="标题" min-width="180" />
      <el-table-column prop="description" label="说明" min-width="180" show-overflow-tooltip />
      <el-table-column prop="classId" label="班级" width="80" />
      <el-table-column prop="startTime" label="开始时间" width="170" />
      <el-table-column prop="endTime" label="截止时间" width="170" />
      <el-table-column label="操作" width="260" fixed="right">
        <template #default="{ row }">
          <el-button size="small" @click="openEdit(row)">编辑</el-button>
          <el-button size="small" type="success" plain @click="viewScoreboard(row)">成绩</el-button>
          <el-button size="small" type="danger" plain @click="remove(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog v-model="dialogVisible" :title="editingId ? '编辑作业' : '新建作业'" width="560px">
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
        <el-form-item label="截止时间">
          <el-date-picker
            v-model="form.endTime"
            type="datetime"
            value-format="YYYY-MM-DDTHH:mm"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="分配班级">
          <el-select v-model="form.classId" clearable placeholder="选择班级" style="width: 100%">
            <el-option v-for="c in classOptions" :key="c.id" :label="c.name" :value="c.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="包含题目">
          <el-select v-model="form.problemIds" multiple filterable style="width: 100%">
            <el-option
              v-for="p in problemOptions"
              :key="p.id"
              :label="`${p.id}. ${p.title}`"
              :value="p.id"
            />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="save">保存</el-button>
      </template>
    </el-dialog>
  </el-card>
</template>

<style scoped>
.toolbar {
  margin-bottom: 16px;
}
</style>
