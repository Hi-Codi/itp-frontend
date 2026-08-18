<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'

import http from '@/api/http'
import MarkdownRenderer from '@/components/MarkdownRenderer.vue'
import { DIFF_LEVELS, diffTag } from '@/utils/difficulty'

interface Problem {
  id: number
  title: string
  difficulty: number
  tags: string[]
  timeLimit: number
  memoryLimit: number
  myStatus?: string
  acCount?: number
}

const router = useRouter()
const loading = ref(false)
const list = ref<Problem[]>([])
const total = ref(0)
const query = reactive({ keyword: '', difficulty: '', tag: '', kind: '', page: 1, pageSize: 10 })

async function fetchList() {
  loading.value = true
  try {
    const data = await http.get<{ list: Problem[]; total: number }>('/problems', { params: query })
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

function onSearch() {
  query.page = 1
  fetchList()
}

function openProblem(row: Problem) {
  router.push(`/student/problems/${row.id}`)
}

// ---- 今日推荐 ----
interface RecommendItem {
  id: number
  title: string
  difficulty: number
  reason: string
}
const recommends = ref<RecommendItem[]>([])
const recoLoading = ref(false)
const aiRecoLoading = ref(false)
const aiRecoText = ref('')

async function loadRecommends() {
  recoLoading.value = true
  try {
    recommends.value = await http.get<RecommendItem[]>('/problems/recommend', {
      params: { limit: 5 },
    })
  } catch {
    recommends.value = []
  } finally {
    recoLoading.value = false
  }
}

async function aiRecommend() {
  if (!recommends.value.length) return
  aiRecoLoading.value = true
  aiRecoText.value = ''
  try {
    const data = await http.post<{ content: string }>('/ai/recommend', {
      problemIds: recommends.value.map((r) => r.id),
    })
    aiRecoText.value = data.content
  } catch (e: any) {
    ElMessage.error(e?.message || 'AI 服务暂不可用')
  } finally {
    aiRecoLoading.value = false
  }
}

// ---- 错题 AI 复习计划 ----
const planDialog = ref(false)
const planLoading = ref(false)
const planText = ref('')

async function generatePlan() {
  planLoading.value = true
  planText.value = ''
  planDialog.value = true
  try {
    const data = await http.get<{ list: Problem[] }>('/problems', {
      params: { kind: 'wrong', pageSize: 100 },
    })
    const items = data.list.map((p) => ({
      id: p.id,
      title: p.title,
      difficulty: p.difficulty,
      tags: p.tags,
    }))
    if (!items.length) {
      planDialog.value = false
      ElMessage.warning('错题本为空，暂无可复习的错题')
      return
    }
    const res = await http.post<{ content: string }>('/ai/review-plan', { items })
    planText.value = res.content
  } catch (e: any) {
    planDialog.value = false
    ElMessage.error(e?.message || 'AI 服务暂不可用')
  } finally {
    planLoading.value = false
  }
}

onMounted(() => {
  fetchList()
  loadRecommends()
})
</script>

<template>
  <el-card shadow="never">
    <el-card v-if="recommends.length" shadow="never" class="reco-card" style="margin-bottom: 16px">
      <template #header>
        <div class="reco-head">
          <span>🎯 今日推荐</span>
          <el-button
            size="small"
            type="primary"
            plain
            :loading="aiRecoLoading"
            @click="aiRecommend"
          >
            AI 推荐语
          </el-button>
        </div>
      </template>
      <div v-loading="recoLoading">
        <div
          v-for="r in recommends"
          :key="r.id"
          class="reco-item"
          @click="router.push(`/student/problems/${r.id}`)"
        >
          <el-tag size="small" :type="diffTag(r.difficulty).type" class="reco-diff">
            {{ diffTag(r.difficulty).label }}
          </el-tag>
          <span class="reco-title">{{ r.id }}. {{ r.title }}</span>
          <span class="reco-reason">{{ r.reason }}</span>
        </div>
        <MarkdownRenderer v-if="aiRecoText" :content="aiRecoText" class="reco-ai" />
      </div>
    </el-card>

    <div class="plan-bar">
      <el-radio-group v-model="query.kind" @change="onSearch">
        <el-radio-button value="">全部题目</el-radio-button>
        <el-radio-button value="favorite">我的收藏</el-radio-button>
        <el-radio-button value="wrong">错题本</el-radio-button>
      </el-radio-group>
      <el-button
        v-if="query.kind === 'wrong'"
        type="warning"
        plain
        :loading="planLoading"
        @click="generatePlan"
      >
        🧠 AI 复习计划
      </el-button>
    </div>

    <el-form inline>
      <el-form-item>
        <el-input
          v-model="query.keyword"
          placeholder="输入题目编号或名称搜索"
          clearable
          style="width: 220px"
          @keyup.enter="onSearch"
        />
      </el-form-item>
      <el-form-item>
        <el-select
          v-model="query.difficulty"
          placeholder="难度"
          clearable
          style="width: 120px"
          @change="onSearch"
        >
          <el-option v-for="lv in DIFF_LEVELS" :key="lv" :label="`难度 ${lv}`" :value="lv" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="onSearch">搜索</el-button>
      </el-form-item>
    </el-form>

    <el-table :data="list" v-loading="loading" @row-click="openProblem" class="clickable">
      <el-table-column prop="id" label="编号" width="80" />
      <el-table-column prop="title" label="题目" min-width="200" />
      <el-table-column label="状态" width="90">
        <template #default="{ row }">
          <el-tag v-if="row.myStatus === 'accepted'" type="success" size="small">已通过</el-tag>
          <el-tag v-else-if="row.myStatus === 'attempted'" type="warning" size="small"
            >已提交</el-tag
          >
          <el-tag v-else type="info" size="small">未做</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="通过数" width="90">
        <template #default="{ row }">{{ row.acCount ?? 0 }}</template>
      </el-table-column>
      <el-table-column label="难度" width="100">
        <template #default="{ row }">
          <el-tag :type="diffTag(row.difficulty).type">{{ diffTag(row.difficulty).label }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="标签" min-width="180">
        <template #default="{ row }">
          <el-tag v-for="t in row.tags" :key="t" size="small" style="margin-right: 4px">
            {{ t }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="timeLimit" label="时限(ms)" width="100" />
      <el-table-column prop="memoryLimit" label="内存(MB)" width="100" />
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

    <el-dialog
      v-model="planDialog"
      title="🧠 AI 错题复习计划"
      width="680px"
      v-loading="planLoading"
    >
      <MarkdownRenderer :content="planText" />
    </el-dialog>
  </el-card>
</template>

<style scoped>
.plan-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  gap: 12px;
  flex-wrap: wrap;
}
.clickable :deep(.el-table__row) {
  cursor: pointer;
}
.reco-card {
  background: #f8faff;
  border-color: #d9e4ff;
}
.reco-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.reco-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 0;
  cursor: pointer;
}
.reco-item:hover .reco-title {
  color: #409eff;
}
.reco-diff {
  flex-shrink: 0;
}
.reco-title {
  color: #303133;
}
.reco-reason {
  color: #909399;
  font-size: 12px;
}
.reco-ai {
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px dashed #e4e7ed;
}
</style>
