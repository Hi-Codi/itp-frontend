<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import * as echarts from 'echarts'

import http from '@/api/http'
import UserProfileForm from '@/components/UserProfileForm.vue'

interface Stats {
  submissions: number
  accepted: number
  solvedProblems: number
  acceptRate: number
  trend: { date: string; count: number }[]
  difficulty: { easy: number; medium: number; hard: number }
  language?: { language: string; count: number }[]
}

const stats = ref<Stats | null>(null)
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
      xAxis: { type: 'category', data: ['简单', '中等', '困难'] },
      yAxis: { type: 'value', minInterval: 1 },
      series: [
        {
          type: 'bar',
          barWidth: 40,
          data: [
            { value: data.difficulty.easy, itemStyle: { color: '#67c23a' } },
            { value: data.difficulty.medium, itemStyle: { color: '#e6a23c' } },
            { value: data.difficulty.hard, itemStyle: { color: '#f56c6c' } },
          ],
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
            name: l.language === 'cpp' ? 'C++' : 'Python',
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
    const data = await http.get<Stats>('/stats/me')
    stats.value = data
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
