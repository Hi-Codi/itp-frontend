<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'

import http from '@/api/http'

interface TagItem {
  id: number
  name: string
  usageCount: number
}

const list = ref<TagItem[]>([])
const loading = ref(false)
const newName = ref('')

async function load() {
  loading.value = true
  try {
    list.value = await http.get<TagItem[]>('/tags')
  } finally {
    loading.value = false
  }
}

async function create() {
  const name = newName.value.trim()
  if (!name) return ElMessage.warning('请输入标签名')
  try {
    await http.post('/tags', { name })
    ElMessage.success('标签已创建')
    newName.value = ''
    load()
  } catch (e: any) {
    ElMessage.error(e?.message || '创建失败')
  }
}

async function rename(row: TagItem) {
  const { value } = await ElMessageBox.prompt('输入新标签名', '重命名标签', {
    inputValue: row.name,
    inputValidator: (v: string) => (v.trim() ? true : '标签名不能为空'),
  })
  if (!value || value.trim() === row.name) return
  try {
    await http.patch(`/tags/${row.id}`, { name: value.trim() })
    ElMessage.success('已重命名（同步更新题目）')
    load()
  } catch (e: any) {
    ElMessage.error(e?.message || '重命名失败')
  }
}

async function remove(row: TagItem) {
  await ElMessageBox.confirm(
    `删除标签「${row.name}」？将从 ${row.usageCount} 道题中移除该标签。`,
    '删除确认',
    { type: 'warning' },
  )
  await http.delete(`/tags/${row.id}`)
  ElMessage.success('标签已删除')
  load()
}

onMounted(load)
</script>

<template>
  <el-card shadow="never">
    <template #header>
      <div class="head">
        <span>标签管理（预定义标签，题目编辑时从此处选择）</span>
        <div class="add">
          <el-input
            v-model="newName"
            placeholder="新标签名"
            style="width: 200px"
            @keyup.enter="create"
          />
          <el-button type="primary" @click="create">新增标签</el-button>
        </div>
      </div>
    </template>
    <el-table :data="list" v-loading="loading">
      <el-table-column prop="id" label="ID" width="80" />
      <el-table-column prop="name" label="标签名" min-width="200" />
      <el-table-column prop="usageCount" label="使用题目数" width="120" />
      <el-table-column label="操作" width="160">
        <template #default="{ row }">
          <el-button type="primary" link @click="rename(row)">重命名</el-button>
          <el-button type="danger" link @click="remove(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>
    <el-empty v-if="!loading && !list.length" description="暂无标签，请先新增" />
  </el-card>
</template>

<style scoped>
.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.add {
  display: flex;
  gap: 8px;
}
</style>
