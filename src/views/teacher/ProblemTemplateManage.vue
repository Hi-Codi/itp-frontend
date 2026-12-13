<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'

import http from '@/api/http'

interface TemplateItem {
  id: number
  name: string
  description: string
  problemIds: number[]
  problemCount: number
  problems: { id: number; title: string }[]
  createdAt: string
}

const list = ref<TemplateItem[]>([])
const loading = ref(false)
const dialogVisible = ref(false)
const saving = ref(false)
const problemOptions = ref<{ id: number; title: string }[]>([])
const form = ref({ name: '', description: '', problemIds: [] as number[] })

async function load() {
  loading.value = true
  try {
    list.value = await http.get<TemplateItem[]>('/templates')
  } finally {
    loading.value = false
  }
}

async function loadProblems() {
  try {
    const data = await http.get<{ id: number; title: string }[]>('/problems/my')
    problemOptions.value = Array.isArray(data) ? data : []
  } catch {
    problemOptions.value = []
  }
}

function openCreate() {
  form.value = { name: '', description: '', problemIds: [] }
  loadProblems()
  dialogVisible.value = true
}

async function save() {
  if (!form.value.name.trim()) return ElMessage.warning('请输入模板名')
  if (!form.value.problemIds.length) return ElMessage.warning('请至少选择一道题目')
  saving.value = true
  try {
    await http.post('/templates', form.value)
    ElMessage.success('模板已创建')
    dialogVisible.value = false
    load()
  } finally {
    saving.value = false
  }
}

async function remove(row: TemplateItem) {
  await ElMessageBox.confirm(`删除模板「${row.name}」？`, '删除确认', { type: 'warning' })
  await http.delete(`/templates/${row.id}`)
  ElMessage.success('模板已删除')
  load()
}

onMounted(load)
</script>

<template>
  <el-card shadow="never">
    <template #header>
      <div class="head">
        <span>题组模板（建作业/比赛时可一键套用）</span>
        <el-button type="primary" @click="openCreate">新建模板</el-button>
      </div>
    </template>

    <el-table :data="list" v-loading="loading">
      <el-table-column prop="name" label="模板名" min-width="160" />
      <el-table-column prop="description" label="说明" min-width="180" show-overflow-tooltip />
      <el-table-column prop="problemCount" label="题目数" width="90" />
      <el-table-column label="题目" min-width="280">
        <template #default="{ row }">
          <el-tag v-for="p in row.problems" :key="p.id" size="small" style="margin: 2px">
            #{{ p.id }} {{ p.title }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="createdAt" label="创建时间" width="180" />
      <el-table-column label="操作" width="90">
        <template #default="{ row }">
          <el-button type="danger" link @click="remove(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>
    <el-empty v-if="!loading && !list.length" description="暂无模板，点击右上角新建" />

    <el-dialog v-model="dialogVisible" title="新建题组模板" width="600px">
      <el-form label-width="80px">
        <el-form-item label="模板名">
          <el-input v-model="form.name" placeholder="如：二分入门题单" maxlength="100" />
        </el-form-item>
        <el-form-item label="说明">
          <el-input
            v-model="form.description"
            type="textarea"
            :rows="2"
            placeholder="可选，模板用途说明"
          />
        </el-form-item>
        <el-form-item label="题目">
          <el-select
            v-model="form.problemIds"
            multiple
            filterable
            placeholder="选择我的题目"
            style="width: 100%"
          >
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
        <el-button type="primary" :loading="saving" @click="save">保存模板</el-button>
      </template>
    </el-dialog>
  </el-card>
</template>

<style scoped>
.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
</style>
