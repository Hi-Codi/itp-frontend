<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import http from '@/api/http'

interface ContestProblem {
  id: number
  title: string
  difficulty: string
  score: number
  timeLimit: number
  memoryLimit: number
}

interface RankingRow {
  userId: number
  totalScore: number
  details: Record<string, { score: number; timeUsed: number }>
}

interface Contest {
  id: number
  title: string
  description: string
  startTime: string
  endTime: string
  isPublic: boolean
  problems: ContestProblem[]
}

const route = useRoute()
const router = useRouter()
const id = Number(route.params.id)
const loading = ref(false)
const contest = ref<Contest | null>(null)
const ranking = ref<RankingRow[]>([])
const tab = ref('problems')

async function loadDetail() {
  const data = await http.get<Contest>(`/contests/${id}`)
  contest.value = data
}

async function loadRanking() {
  const data = await http.get<RankingRow[]>(`/contests/${id}/ranking`)
  ranking.value = data
}

function onTabChange(name: string) {
  if (name === 'ranking') loadRanking()
}

onMounted(async () => {
  loading.value = true
  try {
    await loadDetail()
    await loadRanking()
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div v-loading="loading">
    <el-card v-if="contest" shadow="never">
      <div class="head">
        <h2>{{ contest.title }}</h2>
      </div>
      <p class="desc">{{ contest.description }}</p>
      <p class="time">时间：{{ contest.startTime }} ~ {{ contest.endTime }}</p>

      <el-tabs v-model="tab" @tab-change="onTabChange">
        <el-tab-pane label="比赛题目" name="problems">
          <el-table :data="contest.problems">
            <el-table-column prop="id" label="编号" width="80" />
            <el-table-column label="题目" min-width="220">
              <template #default="{ row }">
                <el-link type="primary" @click="router.push(`/student/problems/${row.id}`)">
                  {{ row.title }}
                </el-link>
              </template>
            </el-table-column>
            <el-table-column prop="difficulty" label="难度" width="100" />
            <el-table-column prop="score" label="分值" width="90" />
            <el-table-column label="操作" width="120">
              <template #default="{ row }">
                <el-button
                  size="small"
                  type="primary"
                  @click="router.push(`/student/problems/${row.id}`)"
                >
                  去解题
                </el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <el-tab-pane label="实时排名" name="ranking">
          <el-table :data="ranking">
            <el-table-column type="index" label="排名" width="80" />
            <el-table-column prop="userId" label="用户 ID" width="100" />
            <el-table-column prop="totalScore" label="总分" width="120">
              <template #default="{ row }">
                <b style="color: #409eff">{{ row.totalScore }}</b>
              </template>
            </el-table-column>
            <el-table-column label="各题得分" min-width="240">
              <template #default="{ row }">
                <el-tag
                  v-for="(v, k) in row.details"
                  :key="k"
                  size="small"
                  :type="v.score > 0 ? 'success' : 'info'"
                  style="margin: 2px 4px"
                >
                  T{{ k }}: {{ v.score }}
                </el-tag>
              </template>
            </el-table-column>
          </el-table>
          <el-empty v-if="ranking.length === 0" description="暂无排名数据" />
        </el-tab-pane>
      </el-tabs>
    </el-card>
  </div>
</template>

<style scoped>
.head {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.desc {
  color: #606266;
}
.time {
  color: #909399;
  font-size: 13px;
}
</style>
