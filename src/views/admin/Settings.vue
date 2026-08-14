<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'

import http from '@/api/http'

interface Setting {
  key: string
  value: string
}

const list = ref<Setting[]>([])
const loading = ref(false)
const dialogVisible = ref(false)
const saving = ref(false)
const editingKey = ref<string | null>(null)
const form = reactive({ key: '', value: '' })

async function fetchList() {
  loading.value = true
  try {
    const data = await http.get<Setting[]>('/settings')
    list.value = data
  } finally {
    loading.value = false
  }
}

function openCreate() {
  editingKey.value = null
  Object.assign(form, { key: '', value: '' })
  dialogVisible.value = true
}

function openEdit(row: Setting) {
  editingKey.value = row.key
  Object.assign(form, { key: row.key, value: row.value })
  dialogVisible.value = true
}

async function save() {
  if (!form.key) {
    ElMessage.warning('请填写配置键')
    return
  }
  saving.value = true
  try {
    await http.put(`/settings/${encodeURIComponent(form.key)}`, { value: form.value })
    ElMessage.success('保存成功')
    dialogVisible.value = false
    fetchList()
  } finally {
    saving.value = false
  }
}

async function remove(row: Setting) {
  await http.delete(`/settings/${encodeURIComponent(row.key)}`)
  ElMessage.success('删除成功')
  fetchList()
}

onMounted(fetchList)
</script>

<template>
  <el-card shadow="never">
    <div class="toolbar">
      <el-button type="primary" @click="openCreate">新增配置</el-button>
    </div>
    <el-table :data="list" v-loading="loading">
      <el-table-column prop="key" label="配置键" min-width="220" />
      <el-table-column prop="value" label="值" min-width="260" />
      <el-table-column label="操作" width="160" fixed="right">
        <template #default="{ row }">
          <el-button size="small" @click="openEdit(row)">编辑</el-button>
          <el-button size="small" type="danger" plain @click="remove(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog v-model="dialogVisible" :title="editingKey ? '编辑配置' : '新增配置'" width="480px">
      <el-form :model="form" label-width="80px">
        <el-form-item label="配置键">
          <el-input v-model="form.key" :disabled="!!editingKey" placeholder="如 site_name" />
        </el-form-item>
        <el-form-item label="配置值">
          <el-input v-model="form.value" type="textarea" :rows="3" />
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
