<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'

import http from '@/api/http'
import MarkdownRenderer from '@/components/MarkdownRenderer.vue'

interface ReviewProblem {
  id: number
  title: string
  difficulty: number
  tags: string[]
  createdBy: number | null
  createdAt: string
}

const list = ref<ReviewProblem[]>([])
const loading = ref(false)

async function fetchList() {
  loading.value = true
  try {
    const data = await http.get<ReviewProblem[]>('/problems/reviews', {
      params: { status: 'pending' },
    })
    list.value = data
  } finally {
    loading.value = false
  }
}

async function approve(row: ReviewProblem) {
  await ElMessageBox.confirm(`确定通过题目「${row.title}」吗？通过后将公开展示。`, '审核', {
    type: 'warning',
  })
  await http.post(`/problems/${row.id}/review`, { action: 'approve' })
  ElMessage.success('已通过')
  fetchList()
}

async function reject(row: ReviewProblem) {
  await ElMessageBox.confirm(`确定驳回题目「${row.title}」吗？`, '审核', { type: 'warning' })
  await http.post(`/problems/${row.id}/review`, { action: 'reject' })
  ElMessage.success('已驳回')
  fetchList()
}

// ---- AI 审核辅助 ----
const aiVisible = ref(false)
const aiLoading = ref(false)
const aiContent = ref('')
const aiTitle = ref('')

async function aiAssess(row: ReviewProblem) {
  aiTitle.value = `AI 评估：${row.title}`
  aiContent.value = ''
  aiVisible.value = true
  aiLoading.value = true
  try {
    const data = await http.post<{ content: string }>('/ai/audit-assist', { problemId: row.id })
    aiContent.value = data.content
  } catch (e: any) {
    ElMessage.error(e?.message || 'AI 服务暂不可用')
  } finally {
    aiLoading.value = false
  }
}

onMounted(fetchList)
</script>

<template>
  <el-card shadow="never">
    <div class="toolbar">
      <el-button type="primary" @click="fetchList">刷新</el-button>
    </div>
    <el-table :data="list" v-loading="loading">
      <el-table-column prop="id" label="编号" width="80" />
      <el-table-column prop="title" label="题目" min-width="220" />
      <el-table-column prop="difficulty" label="难度" width="100" />
      <el-table-column label="标签" min-width="160">
        <template #default="{ row }">
          <el-tag v-for="t in row.tags" :key="t" size="small" style="margin-right: 4px">{{
            t
          }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="createdBy" label="提交者 ID" width="110" />
      <el-table-column prop="createdAt" label="提交时间" width="180" />
      <el-table-column label="操作" width="230" fixed="right">
        <template #default="{ row }">
          <el-button size="small" type="warning" plain @click="aiAssess(row)">AI 评估</el-button>
          <el-button size="small" type="success" @click="approve(row)">通过</el-button>
          <el-button size="small" type="danger" plain @click="reject(row)">驳回</el-button>
        </template>
      </el-table-column>
    </el-table>
    <el-empty v-if="!loading && list.length === 0" description="暂无待审核题目" />

    <el-dialog v-model="aiVisible" :title="aiTitle" width="780px" top="6vh">
      <div v-loading="aiLoading" class="ai-body">
        <MarkdownRenderer v-if="aiContent" :content="aiContent" />
        <el-empty v-else description="AI 正在思考，请稍候..." :image-size="60" />
      </div>
    </el-dialog>
  </el-card>
</template>

<style scoped>
.toolbar {
  margin-bottom: 16px;
}
.ai-body {
  min-height: 240px;
  max-height: 56vh;
  overflow-y: auto;
}
</style>
