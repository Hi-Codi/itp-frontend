<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useRouter } from 'vue-router'

import http from '@/api/http'

interface Problem {
  id: number
  title: string
  difficulty: number
  status: string
  isPublic: boolean
  tags: string[]
  createdAt: string
  updatedAt: string
}

const router = useRouter()
const list = ref<Problem[]>([])
const loading = ref(false)
const keyword = ref('')

const statusMap: Record<
  string,
  { label: string; type: 'info' | 'warning' | 'success' | 'danger' }
> = {
  draft: { label: '草稿', type: 'info' },
  pending: { label: '待审核', type: 'warning' },
  approved: { label: '已通过', type: 'success' },
  rejected: { label: '已驳回', type: 'danger' },
}

async function fetchList() {
  loading.value = true
  try {
    const data = await http.get<Problem[]>('/problems/my', {
      params: { keyword: keyword.value || undefined },
    })
    list.value = data
  } finally {
    loading.value = false
  }
}

function onSearch() {
  fetchList()
}

function onReset() {
  keyword.value = ''
  fetchList()
}

async function remove(row: Problem) {
  await ElMessageBox.confirm(`确定删除题目「${row.title}」吗？删除后不可恢复。`, '提示', {
    type: 'warning',
  })
  await http.delete(`/problems/${row.id}`)
  ElMessage.success('删除成功')
  fetchList()
}

async function submitReview(row: Problem) {
  await http.post(`/problems/${row.id}/submit-review`)
  ElMessage.success('已提交审核')
  fetchList()
}

async function clone(row: Problem) {
  const data = await http.post<{ id: number }>(`/problems/${row.id}/clone`)
  ElMessage.success(`已复制为新题目 #${data.id}`)
  fetchList()
}

onMounted(fetchList)
</script>

<template>
  <el-card shadow="never">
    <div class="toolbar">
      <div class="search">
        <el-input
          v-model="keyword"
          placeholder="输入题目编号或名称搜索"
          clearable
          style="width: 260px"
          @keyup.enter="onSearch"
          @clear="onSearch"
        />
        <el-button type="primary" @click="onSearch">搜索</el-button>
        <el-button @click="onReset">重置</el-button>
      </div>
      <el-button type="primary" @click="router.push('/teacher/problem/edit')">新建题目</el-button>
    </div>
    <el-table :data="list" v-loading="loading">
      <el-table-column prop="id" label="编号" width="80" />
      <el-table-column prop="title" label="题目" min-width="200" />
      <el-table-column prop="difficulty" label="难度" width="100" />
      <el-table-column label="状态" width="110">
        <template #default="{ row }">
          <el-tag :type="statusMap[row.status]?.type">{{
            statusMap[row.status]?.label || row.status
          }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="公开" width="90">
        <template #default="{ row }">
          <el-tag :type="row.isPublic ? 'success' : 'info'" size="small">
            {{ row.isPublic ? '是' : '否' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="标签" min-width="160">
        <template #default="{ row }">
          <el-tag v-for="t in row.tags" :key="t" size="small" style="margin-right: 4px">{{
            t
          }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="260" fixed="right">
        <template #default="{ row }">
          <el-button size="small" @click="router.push(`/teacher/problem/edit/${row.id}`)"
            >编辑</el-button
          >
          <el-button size="small" type="primary" plain @click="clone(row)">复制</el-button>
          <el-button size="small" type="primary" plain @click="submitReview(row)">送审</el-button>
          <el-button size="small" type="danger" plain @click="remove(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>
  </el-card>
</template>

<style scoped>
.toolbar {
  margin-bottom: 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.search {
  display: flex;
  gap: 8px;
  align-items: center;
}
</style>
