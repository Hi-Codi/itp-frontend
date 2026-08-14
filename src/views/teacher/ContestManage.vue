<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'

import http from '@/api/http'

interface ProblemOption {
  id: number
  title: string
}

interface Contest {
  id: number
  title: string
  description: string
  startTime: string
  endTime: string
  isPublic: boolean
  classId: number | null
}

const list = ref<Contest[]>([])
const loading = ref(false)
const dialogVisible = ref(false)
const saving = ref(false)
const editingId = ref<number | null>(null)
const problemOptions = ref<ProblemOption[]>([])
const classOptions = ref<{ id: number; name: string }[]>([])

const form = reactive({
  title: '',
  description: '',
  startTime: '',
  endTime: '',
  isPublic: true,
  classId: null as number | null,
  problemIds: [] as number[],
})

const defaultStart = () => new Date(Date.now()).toISOString().slice(0, 16)
const defaultEnd = () => new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString().slice(0, 16)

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

function openCreate() {
  editingId.value = null
  Object.assign(form, {
    title: '',
    description: '',
    startTime: defaultStart(),
    endTime: defaultEnd(),
    isPublic: true,
    classId: null,
    problemIds: [],
  })
  dialogVisible.value = true
  fetchProblemOptions()
  fetchClassOptions()
}

async function openEdit(row: Contest) {
  editingId.value = row.id
  const detail = await http.get<{
    title: string
    description: string
    startTime: string
    endTime: string
    isPublic: boolean
    classId: number | null
    problems: ProblemOption[]
  }>(`/contests/${row.id}`)
  Object.assign(form, {
    title: detail.title,
    description: detail.description,
    startTime: detail.startTime.slice(0, 16),
    endTime: detail.endTime.slice(0, 16),
    isPublic: detail.isPublic,
    classId: detail.classId,
    problemIds: detail.problems.map((p) => p.id),
  })
  dialogVisible.value = true
  fetchProblemOptions()
  fetchClassOptions()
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
      classId: form.classId,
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

async function viewRanking(row: Contest) {
  const data = await http.get<{ userId: number; totalScore: number }[]>(
    `/contests/${row.id}/ranking`,
  )
  ElMessageBox.alert(
    data.length
      ? data.map((r, i) => `${i + 1}. 用户 #${r.userId} — 总分 ${r.totalScore}`).join('<br/>')
      : '暂无排名数据',
    `「${row.title}」排名`,
    { dangerouslyUseHTMLString: true },
  )
}

onMounted(fetchList)
</script>

<template>
  <el-card shadow="never">
    <div class="toolbar">
      <el-button type="primary" @click="openCreate">新建比赛</el-button>
    </div>
    <el-table :data="list" v-loading="loading">
      <el-table-column prop="id" label="编号" width="80" />
      <el-table-column prop="title" label="标题" min-width="180" />
      <el-table-column prop="classId" label="班级" width="80" />
      <el-table-column prop="startTime" label="开始时间" width="170" />
      <el-table-column prop="endTime" label="结束时间" width="170" />
      <el-table-column label="公开" width="90">
        <template #default="{ row }">
          <el-tag :type="row.isPublic ? 'success' : 'info'" size="small">
            {{ row.isPublic ? '是' : '否' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="260" fixed="right">
        <template #default="{ row }">
          <el-button size="small" @click="openEdit(row)">编辑</el-button>
          <el-button size="small" type="success" plain @click="viewRanking(row)">排名</el-button>
          <el-button size="small" type="danger" plain @click="remove(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog v-model="dialogVisible" :title="editingId ? '编辑比赛' : '新建比赛'" width="560px">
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
