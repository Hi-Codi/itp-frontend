<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'

import http from '@/api/http'
import { diffTag } from '@/utils/difficulty'

interface RecycleItem {
  id: number
  title: string
  difficulty: number
  status: string
  createdBy: number | null
  createdAt: string
  deletedAt: string
}

const list = ref<RecycleItem[]>([])
const loading = ref(false)
const keyword = ref('')

async function load() {
  loading.value = true
  try {
    list.value = await http.get<RecycleItem[]>('/problems/recycle', {
      params: { keyword: keyword.value || undefined },
    })
  } finally {
    loading.value = false
  }
}

async function restore(row: RecycleItem) {
  await http.post(`/problems/${row.id}/restore`)
  ElMessage.success('已恢复')
  load()
}

async function permanent(row: RecycleItem) {
  await ElMessageBox.confirm(
    `永久删除题目「${row.title}」？该操作不可恢复，其测试数据与提交记录将一并删除。`,
    '永久删除',
    { type: 'warning' },
  )
  await http.delete(`/problems/${row.id}/permanent`)
  ElMessage.success('已永久删除')
  load()
}

onMounted(load)
</script>

<template>
  <el-card shadow="never">
    <template #header>
      <div class="head">
        <span>回收站（软删除题目）</span>
        <div class="ops">
          <el-input
            v-model="keyword"
            placeholder="按标题搜索"
            style="width: 200px"
            clearable
            @keyup.enter="load"
          />
          <el-button type="primary" @click="load">搜索</el-button>
        </div>
      </div>
    </template>
    <el-table :data="list" v-loading="loading">
      <el-table-column prop="id" label="编号" width="80" />
      <el-table-column prop="title" label="标题" min-width="220" />
      <el-table-column label="难度" width="110">
        <template #default="{ row }">{{ diffTag(row.difficulty).label }}</template>
      </el-table-column>
      <el-table-column prop="status" label="状态" width="100" />
      <el-table-column prop="deletedAt" label="删除时间" width="180" />
      <el-table-column label="操作" width="160">
        <template #default="{ row }">
          <el-button type="primary" link @click="restore(row)">恢复</el-button>
          <el-button type="danger" link @click="permanent(row)">永久删除</el-button>
        </template>
      </el-table-column>
    </el-table>
    <el-empty v-if="!loading && !list.length" description="回收站为空" />
  </el-card>
</template>

<style scoped>
.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.ops {
  display: flex;
  gap: 8px;
}
</style>
