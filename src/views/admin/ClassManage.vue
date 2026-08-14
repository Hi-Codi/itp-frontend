<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'

import http from '@/api/http'

interface ClassItem {
  id: number
  name: string
  teacherId: number | null
  memberCount: number
  courseCount: number
}

interface UserOption {
  id: number
  username: string
  name: string
}

interface CourseOption {
  id: number
  title: string
}

interface ClassCourse {
  courseId: number
  title: string
  description: string
}

interface Member {
  id: number
  studentId: number
  username: string
  name: string
}

const list = ref<ClassItem[]>([])
const loading = ref(false)
const dialogVisible = ref(false)
const saving = ref(false)
const editingId = ref<number | null>(null)
const teacherOptions = ref<UserOption[]>([])
const courseOptions = ref<CourseOption[]>([])

const form = reactive({
  name: '',
  teacherId: null as number | null,
  courseIds: [] as number[],
})

const memberDialog = ref(false)
const currentClass = ref<ClassItem | null>(null)
const members = ref<Member[]>([])
const memberLoading = ref(false)
const addStudentId = ref<number | null>(null)

async function fetchList() {
  loading.value = true
  try {
    const data = await http.get<ClassItem[]>('/classes')
    list.value = data
  } finally {
    loading.value = false
  }
}

async function fetchOptions() {
  const teachers = await http.get<{ list: UserOption[] }>('/users', {
    params: { role: 'teacher', pageSize: 100 },
  })
  teacherOptions.value = teachers.list
  const courses = await http.get<CourseOption[]>('/courses')
  courseOptions.value = courses
}

function openCreate() {
  editingId.value = null
  Object.assign(form, { name: '', teacherId: null, courseIds: [] })
  dialogVisible.value = true
  fetchOptions()
}

async function openEdit(row: ClassItem) {
  editingId.value = row.id
  Object.assign(form, { name: row.name, teacherId: row.teacherId, courseIds: [] })
  const courses = await http.get<ClassCourse[]>(`/classes/${row.id}/courses`)
  form.courseIds = courses.map((c) => c.courseId)
  dialogVisible.value = true
  fetchOptions()
}

async function save() {
  if (!form.name) {
    ElMessage.warning('请填写班级名称')
    return
  }
  saving.value = true
  try {
    const payload = { name: form.name, teacherId: form.teacherId, courseIds: form.courseIds }
    if (editingId.value) {
      await http.patch(`/classes/${editingId.value}`, payload)
    } else {
      await http.post('/classes', payload)
    }
    ElMessage.success('保存成功')
    dialogVisible.value = false
    fetchList()
  } finally {
    saving.value = false
  }
}

async function remove(row: ClassItem) {
  await ElMessageBox.confirm(`确定删除班级「${row.name}」吗？`, '提示', { type: 'warning' })
  await http.delete(`/classes/${row.id}`)
  ElMessage.success('删除成功')
  fetchList()
}

async function openMembers(row: ClassItem) {
  currentClass.value = row
  addStudentId.value = null
  memberDialog.value = true
  memberLoading.value = true
  try {
    const data = await http.get<Member[]>(`/classes/${row.id}/members`)
    members.value = data
  } finally {
    memberLoading.value = false
  }
}

async function addMember() {
  if (!currentClass.value || !addStudentId.value) {
    ElMessage.warning('请输入学生 ID')
    return
  }
  await http.post(`/classes/${currentClass.value.id}/members`, { studentId: addStudentId.value })
  ElMessage.success('添加成功')
  addStudentId.value = null
  openMembers(currentClass.value)
  fetchList()
}

async function removeMember(member: Member) {
  if (!currentClass.value) return
  await http.delete(`/classes/${currentClass.value.id}/members/${member.studentId}`)
  ElMessage.success('已移除')
  openMembers(currentClass.value)
  fetchList()
}

onMounted(fetchList)
</script>

<template>
  <el-card shadow="never">
    <div class="toolbar">
      <el-button type="primary" @click="openCreate">新建班级</el-button>
    </div>
    <el-table :data="list" v-loading="loading">
      <el-table-column prop="id" label="编号" width="80" />
      <el-table-column prop="name" label="班级名称" min-width="160" />
      <el-table-column prop="teacherId" label="负责教师 ID" width="120" />
      <el-table-column prop="memberCount" label="学生人数" width="100" />
      <el-table-column prop="courseCount" label="课程数" width="90" />
      <el-table-column label="操作" width="240" fixed="right">
        <template #default="{ row }">
          <el-button size="small" type="success" plain @click="openMembers(row)">成员</el-button>
          <el-button size="small" @click="openEdit(row)">编辑</el-button>
          <el-button size="small" type="danger" plain @click="remove(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog v-model="dialogVisible" :title="editingId ? '编辑班级' : '新建班级'" width="520px">
      <el-form :model="form" label-width="90px">
        <el-form-item label="班级名称">
          <el-input v-model="form.name" />
        </el-form-item>
        <el-form-item label="负责教师">
          <el-select
            v-model="form.teacherId"
            clearable
            filterable
            placeholder="选择教师"
            style="width: 100%"
          >
            <el-option
              v-for="t in teacherOptions"
              :key="t.id"
              :label="`${t.name} (${t.username})`"
              :value="t.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="分配课程">
          <el-select
            v-model="form.courseIds"
            multiple
            filterable
            placeholder="选择课程"
            style="width: 100%"
          >
            <el-option v-for="c in courseOptions" :key="c.id" :label="c.title" :value="c.id" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="save">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="memberDialog" :title="`班级成员 - ${currentClass?.name}`" width="600px">
      <div class="add-row">
        <el-input-number v-model="addStudentId" :min="1" placeholder="学生 ID" />
        <el-button type="primary" @click="addMember">添加学生</el-button>
      </div>
      <el-table :data="members" v-loading="memberLoading">
        <el-table-column prop="studentId" label="学生 ID" width="100" />
        <el-table-column prop="username" label="用户名" width="140" />
        <el-table-column prop="name" label="姓名" min-width="140" />
        <el-table-column label="操作" width="100">
          <template #default="{ row }">
            <el-button size="small" type="danger" link @click="removeMember(row)">移除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-dialog>
  </el-card>
</template>

<style scoped>
.toolbar {
  margin-bottom: 16px;
}
.add-row {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
}
</style>
