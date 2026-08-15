<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'

import http from '@/api/http'

interface Problem {
  id: number
  title: string
  difficulty: string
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

const difficultyMap: Record<string, { label: string; type: 'success' | 'warning' | 'danger' }> = {
  easy: { label: '简单', type: 'success' },
  medium: { label: '中等', type: 'warning' },
  hard: { label: '困难', type: 'danger' },
}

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

onMounted(fetchList)
</script>

<template>
  <el-card shadow="never">
    <el-radio-group v-model="query.kind" @change="onSearch" style="margin-bottom: 16px">
      <el-radio-button value="">全部题目</el-radio-button>
      <el-radio-button value="favorite">我的收藏</el-radio-button>
      <el-radio-button value="wrong">错题本</el-radio-button>
    </el-radio-group>

    <el-form inline>
      <el-form-item>
        <el-input
          v-model="query.keyword"
          placeholder="搜索题目名称"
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
          <el-option label="简单" value="easy" />
          <el-option label="中等" value="medium" />
          <el-option label="困难" value="hard" />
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
          <el-tag :type="difficultyMap[row.difficulty]?.type">
            {{ difficultyMap[row.difficulty]?.label || row.difficulty }}
          </el-tag>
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
  </el-card>
</template>

<style scoped>
.clickable :deep(.el-table__row) {
  cursor: pointer;
}
</style>
