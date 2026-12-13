<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'

import http from '@/api/http'
import { downloadCsv } from '@/utils/csv'

interface User {
  id: number
  username: string
  name: string
  email: string
  role: string
  createdAt: string
}

const list = ref<User[]>([])
const total = ref(0)
const loading = ref(false)
const query = reactive({ role: '', keyword: '', page: 1, pageSize: 10 })
const dialogVisible = ref(false)
const editingId = ref<number | null>(null)
const saving = ref(false)
const form = reactive({ username: '', password: '', name: '', email: '', role: 'student' })

const roleMap: Record<string, string> = { student: '学生', teacher: '教师', admin: '管理员' }
const roleTypeMap: Record<string, 'info' | 'warning' | 'danger'> = {
  student: 'info',
  teacher: 'warning',
  admin: 'danger',
}

async function fetchList() {
  loading.value = true
  try {
    const data = await http.get<{ list: User[]; total: number }>('/users', { params: query })
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

function openCreate() {
  editingId.value = null
  Object.assign(form, { username: '', password: '', name: '', email: '', role: 'student' })
  dialogVisible.value = true
}

function openEdit(row: User) {
  editingId.value = row.id
  Object.assign(form, {
    username: row.username,
    password: '',
    name: row.name,
    email: row.email,
    role: row.role,
  })
  dialogVisible.value = true
}

async function save() {
  const username = form.username.trim()
  const email = form.email.trim()
  if (!username) {
    ElMessage.warning('请填写用户名')
    return
  }
  if (username.length < 3) {
    ElMessage.warning('用户名至少 3 位')
    return
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    ElMessage.warning('邮箱格式不正确')
    return
  }
  if (!editingId.value && !form.password) {
    ElMessage.warning('请填写初始密码')
    return
  }
  if (form.password && form.password.length < 6) {
    ElMessage.warning('密码至少 6 位')
    return
  }
  saving.value = true
  try {
    const base = {
      // 空姓名不提交，交给后端回退为用户名
      name: form.name.trim() || undefined,
      // 空邮箱是合法值，后端会按未填写处理
      email,
      role: form.role,
    }
    if (editingId.value) {
      const payload: Record<string, unknown> = { ...base }
      if (form.password) payload.password = form.password
      await http.patch(`/users/${editingId.value}`, payload)
    } else {
      await http.post('/users', {
        username,
        password: form.password,
        ...base,
      })
    }
    ElMessage.success('保存成功')
    dialogVisible.value = false
    fetchList()
  } finally {
    saving.value = false
  }
}

async function remove(row: User) {
  await ElMessageBox.confirm(`确定删除用户「${row.username}」吗？`, '提示', { type: 'warning' })
  await http.delete(`/users/${row.id}`)
  ElMessage.success('删除成功')
  fetchList()
}

function onSearch() {
  query.page = 1
  fetchList()
}

const importDialog = ref(false)
const importText = ref('')
const importing = ref(false)

function openImport() {
  importText.value = ''
  importDialog.value = true
}

async function importUsers() {
  const lines = importText.value
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
  const users = lines.map((line) => {
    const parts = line.split(',').map((p) => p.trim())
    return {
      username: parts[0],
      password: parts[1],
      role: (parts[2] || 'student') as 'student' | 'teacher' | 'admin',
      name: parts[3] || undefined,
    }
  })
  if (!users.length) {
    ElMessage.warning('请输入用户数据')
    return
  }
  if (users.some((u) => !u.username || !u.password)) {
    ElMessage.warning('每行格式：用户名,密码,角色,姓名')
    return
  }
  importing.value = true
  try {
    const data = await http.post<{ created: number; skipped: number }>('/users/import', { users })
    ElMessage.success(`导入成功 ${data.created} 个，跳过 ${data.skipped} 个`)
    importDialog.value = false
    fetchList()
  } finally {
    importing.value = false
  }
}

async function exportUsers() {
  const data =
    await http.get<{ id: number; username: string; name: string; role: string; email: string }[]>(
      '/stats/export/users',
    )
  const rows = [
    ['ID', '用户名', '姓名', '角色', '邮箱'],
    ...data.map((u) => [u.id, u.username, u.name, u.role, u.email]),
  ]
  downloadCsv('用户导出.csv', rows)
}

onMounted(fetchList)
</script>

<template>
  <el-card shadow="never">
    <div class="toolbar">
      <el-form inline>
        <el-form-item>
          <el-input
            v-model="query.keyword"
            placeholder="搜索用户名/姓名"
            clearable
            style="width: 200px"
            @keyup.enter="onSearch"
          />
        </el-form-item>
        <el-form-item>
          <el-select
            v-model="query.role"
            placeholder="角色"
            clearable
            style="width: 120px"
            @change="onSearch"
          >
            <el-option label="学生" value="student" />
            <el-option label="教师" value="teacher" />
            <el-option label="管理员" value="admin" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="onSearch">查询</el-button>
        </el-form-item>
        <el-form-item>
          <el-button type="success" @click="openCreate">新建用户</el-button>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" plain @click="openImport">批量导入</el-button>
        </el-form-item>
        <el-form-item>
          <el-button @click="exportUsers">导出用户</el-button>
        </el-form-item>
      </el-form>
    </div>

    <el-table :data="list" v-loading="loading">
      <el-table-column prop="id" label="ID" width="80" />
      <el-table-column prop="username" label="用户名" min-width="120" />
      <el-table-column prop="name" label="姓名" min-width="120" />
      <el-table-column prop="email" label="邮箱" min-width="180" />
      <el-table-column label="角色" width="110">
        <template #default="{ row }">
          <el-tag :type="roleTypeMap[row.role]">{{ roleMap[row.role] || row.role }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="createdAt" label="创建时间" width="180" />
      <el-table-column label="操作" width="160" fixed="right">
        <template #default="{ row }">
          <el-button size="small" @click="openEdit(row)">编辑</el-button>
          <el-button size="small" type="danger" plain @click="remove(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-pagination
      style="margin-top: 16px; justify-content: flex-end"
      background
      layout="total, prev, pager, next"
      :total="total"
      :page-size="query.pageSize"
      v-model:current-page="query.page"
      @current-change="fetchList"
    />

    <el-dialog v-model="dialogVisible" :title="editingId ? '编辑用户' : '新建用户'" width="480px">
      <el-form :model="form" label-width="80px">
        <el-form-item label="用户名">
          <el-input v-model="form.username" :disabled="!!editingId" />
        </el-form-item>
        <el-form-item :label="editingId ? '重置密码' : '密码'">
          <el-input
            v-model="form.password"
            type="password"
            show-password
            :placeholder="editingId ? '留空则不修改' : '初始密码'"
          />
        </el-form-item>
        <el-form-item label="姓名">
          <el-input v-model="form.name" />
        </el-form-item>
        <el-form-item label="邮箱">
          <el-input v-model="form.email" />
        </el-form-item>
        <el-form-item label="角色">
          <el-select v-model="form.role" style="width: 100%">
            <el-option label="学生" value="student" />
            <el-option label="教师" value="teacher" />
            <el-option label="管理员" value="admin" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="save">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="importDialog" title="批量导入用户" width="560px">
      <el-alert
        type="info"
        :closable="false"
        title="每行格式：用户名,密码,角色,姓名（角色：student / teacher / admin）"
        style="margin-bottom: 12px"
      />
      <el-input
        v-model="importText"
        type="textarea"
        :rows="8"
        placeholder="student1,123456,student,张三&#10;teacher1,123456,teacher,李老师"
      />
      <template #footer>
        <el-button @click="importDialog = false">取消</el-button>
        <el-button type="primary" :loading="importing" @click="importUsers">导入</el-button>
      </template>
    </el-dialog>
  </el-card>
</template>

<style scoped>
.toolbar {
  margin-bottom: 8px;
}
</style>
