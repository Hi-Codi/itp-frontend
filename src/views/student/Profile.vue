<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import * as echarts from 'echarts'

import http from '@/api/http'
import UserProfileForm from '@/components/UserProfileForm.vue'
import { languageLabel } from '@/utils/language'

interface Stats {
  submissions: number
  accepted: number
  solvedProblems: number
  acceptRate: number
  trend: { date: string; count: number }[]
  difficulty: { level: number; count: number }[]
  language?: { language: string; count: number }[]
}

interface Achievement {
  streakDays: number
  maxStreakDays: number
  exp: number
  level: number
  levelProgress: number
  levelExp: number
  badges: { id: string; name: string; icon: string; desc: string; unlocked: boolean }[]
}

const stats = ref<Stats | null>(null)
const ach = ref<Achievement | null>(null)
const loading = ref(false)

const trendChartRef = ref<HTMLDivElement>()
const diffChartRef = ref<HTMLDivElement>()
const langChartRef = ref<HTMLDivElement>()
let charts: echarts.ECharts[] = []

function disposeCharts() {
  charts.forEach((c) => c.dispose())
  charts = []
}

function renderCharts(data: Stats) {
  disposeCharts()
  if (trendChartRef.value) {
    const c = echarts.init(trendChartRef.value)
    c.setOption({
      title: { text: '近 14 天提交趋势', textStyle: { fontSize: 14 } },
      tooltip: { trigger: 'axis' },
      grid: { left: 40, right: 16, top: 40, bottom: 28 },
      xAxis: { type: 'category', data: data.trend.map((t) => t.date.slice(5)) },
      yAxis: { type: 'value', minInterval: 1 },
      series: [
        {
          type: 'line',
          smooth: true,
          data: data.trend.map((t) => t.count),
          areaStyle: { opacity: 0.15 },
        },
      ],
    })
    charts.push(c)
  }
  if (diffChartRef.value) {
    const c = echarts.init(diffChartRef.value)
    c.setOption({
      title: { text: '已通过题目难度分布', textStyle: { fontSize: 14 } },
      tooltip: {},
      grid: { left: 40, right: 16, top: 40, bottom: 28 },
      xAxis: { type: 'category', data: data.difficulty.map((d) => d.level) },
      yAxis: { type: 'value', minInterval: 1 },
      series: [
        {
          type: 'bar',
          barWidth: 32,
          data: data.difficulty.map((d) => ({
            value: d.count,
            itemStyle: { color: d.level <= 3 ? '#67c23a' : d.level <= 6 ? '#e6a23c' : '#f56c6c' },
          })),
        },
      ],
    })
    charts.push(c)
  }
  if (langChartRef.value && data.language?.length) {
    const c = echarts.init(langChartRef.value)
    c.setOption({
      title: { text: '提交语言分布', textStyle: { fontSize: 14 } },
      tooltip: {},
      series: [
        {
          type: 'pie',
          radius: ['40%', '68%'],
          data: data.language.map((l) => ({
            name: languageLabel(l.language),
            value: l.count,
          })),
        },
      ],
    })
    charts.push(c)
  }
}

onMounted(async () => {
  loading.value = true
  try {
    const [data, achData] = await Promise.all([
      http.get<Stats>('/stats/me'),
      http.get<Achievement>('/stats/achievements'),
    ])
    stats.value = data
    ach.value = achData
    await nextTick()
    renderCharts(data)
  } finally {
    loading.value = false
  }
})

onBeforeUnmount(disposeCharts)
</script>

<template>
  <div>
    <el-row :gutter="16">
      <el-col :span="12">
        <UserProfileForm />
      </el-col>
      <el-col :span="12">
        <el-card shadow="never" v-loading="loading">
          <template #header>做题统计</template>
          <el-row v-if="stats" :gutter="16">
            <el-col :span="6">
              <div class="stat">
                <div class="num">{{ stats.submissions }}</div>
                <div class="label">总提交</div>
              </div>
            </el-col>
            <el-col :span="6">
              <div class="stat">
                <div class="num success">{{ stats.accepted }}</div>
                <div class="label">通过提交</div>
              </div>
            </el-col>
            <el-col :span="6">
              <div class="stat">
                <div class="num primary">{{ stats.solvedProblems }}</div>
                <div class="label">已通过题目</div>
              </div>
            </el-col>
            <el-col :span="6">
              <div class="stat">
                <div class="num warning">{{ stats.acceptRate }}%</div>
                <div class="label">通过率</div>
              </div>
            </el-col>
          </el-row>
          <el-empty v-else-if="!loading" description="暂无做题数据" />
        </el-card>
      </el-col>
    </el-row>

    <el-card v-if="ach" shadow="never" class="ach-card">
      <template #header>成就与学习目标</template>
      <div class="ach-top">
        <div class="ach-item">
          <div class="num primary">Lv.{{ ach.level }}</div>
          <div class="label">等级 · {{ ach.exp }} 经验</div>
          <el-progress
            :percentage="ach.levelProgress"
            :stroke-width="12"
            :text-inside="true"
            :format="() => (ach ? `${ach.exp} 经验` : '')"
            class="ach-progress"
          />
        </div>
        <div class="ach-item">
          <div class="num warning">{{ ach.streakDays }}</div>
          <div class="label">当前连续天数</div>
        </div>
        <div class="ach-item">
          <div class="num success">{{ ach.maxStreakDays }}</div>
          <div class="label">最长连续天数</div>
        </div>
        <div class="ach-item">
          <div class="num">
            {{ ach.badges.filter((b) => b.unlocked).length }}/{{ ach.badges.length }}
          </div>
          <div class="label">已解锁徽章</div>
        </div>
      </div>
      <div class="badge-grid">
        <div
          v-for="b in ach.badges"
          :key="b.id"
          class="badge"
          :class="{ locked: !b.unlocked }"
          :title="b.desc"
        >
          <div class="badge-icon">{{ b.icon }}</div>
          <div class="badge-name">{{ b.name }}</div>
        </div>
      </div>
    </el-card>

    <el-row :gutter="16" style="margin-top: 16px">
      <el-col :span="12">
        <el-card shadow="never">
          <div ref="trendChartRef" class="chart" />
        </el-card>
      </el-col>
      <el-col :span="12">
        <el-card shadow="never">
          <div ref="diffChartRef" class="chart" />
        </el-card>
      </el-col>
      <el-col :span="12" style="margin-top: 16px">
        <el-card shadow="never">
          <div ref="langChartRef" class="chart" />
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<style scoped>
.ach-card {
  margin-top: 16px;
}
.ach-top {
  display: flex;
  gap: 32px;
  flex-wrap: wrap;
  margin-bottom: 16px;
}
.ach-item {
  min-width: 120px;
}
.ach-progress {
  max-width: 280px;
  margin-top: 8px;
}
.badge-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(96px, 1fr));
  gap: 12px;
}
.badge {
  text-align: center;
  padding: 12px 8px;
  border-radius: 8px;
  background: #f5f7fa;
  transition: 0.2s;
}
.badge:hover {
  transform: translateY(-2px);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}
.badge.locked {
  filter: grayscale(1);
  opacity: 0.45;
}
.badge-icon {
  font-size: 28px;
}
.badge-name {
  font-size: 12px;
  color: #606266;
  margin-top: 4px;
}
.stat {
  text-align: center;
  padding: 12px 0;
}
.num {
  font-size: 30px;
  font-weight: 700;
  color: #303133;
}
.num.success {
  color: #67c23a;
}
.num.primary {
  color: #409eff;
}
.num.warning {
  color: #e6a23c;
}
.label {
  color: #909399;
  margin-top: 4px;
}
.chart {
  width: 100%;
  height: 280px;
}
</style>
