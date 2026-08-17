<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'

import http from '@/api/http'
import MarkdownRenderer from '@/components/MarkdownRenderer.vue'

interface Overview {
  users: number
  problems: number
  submissions: number
  accepted: number
  roleCounts: { role: string; cnt: number }[]
}

const data = ref<Overview | null>(null)
const loading = ref(false)
const judge = ref<{ pending: number; judging: number } | null>(null)
const health = ref<{ ok: boolean; time: string } | null>(null)
const exporting = ref(false)

async function exportProblems() {
  exporting.value = true
  try {
    const list = await http.get<unknown[]>('/stats/export/problems')
    const json = JSON.stringify(list, null, 2)
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `题库导出-${new Date().toISOString().slice(0, 10)}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  } finally {
    exporting.value = false
  }
}

const roleLabel: Record<string, string> = {
  student: '学生',
  teacher: '教师',
  admin: '管理员',
}

// ---- AI 运营报告 ----
const aiVisible = ref(false)
const aiLoading = ref(false)
const aiContent = ref('')

async function openAiReport() {
  aiVisible.value = true
  aiLoading.value = true
  aiContent.value = ''
  try {
    const data = await http.post<{ content: string }>('/ai/platform-report')
    aiContent.value = data.content
  } catch (e: any) {
    ElMessage.error(e?.message || 'AI 服务暂不可用')
  } finally {
    aiLoading.value = false
  }
}

// ---- 数据备份 ----
interface BackupItem {
  name: string
  size: number
  createdAt: string
}
const backups = ref<BackupItem[]>([])
const backupLoading = ref(false)
const backupRunning = ref(false)

async function loadBackups() {
  backupLoading.value = true
  try {
    backups.value = await http.get<BackupItem[]>('/stats/backups')
  } catch {
    backups.value = []
  } finally {
    backupLoading.value = false
  }
}

async function runBackup() {
  backupRunning.value = true
  try {
    const data = await http.post<{ name: string }>('/stats/backup/run')
    ElMessage.success(`备份完成：${data.name}`)
    loadBackups()
  } catch (e: any) {
    ElMessage.error(e?.message || '备份失败')
  } finally {
    backupRunning.value = false
  }
}

onMounted(async () => {
  loading.value = true
  try {
    const d = await http.get<Overview>('/stats/overview')
    data.value = d
    const j = await http.get<{ pending: number; judging: number }>('/stats/judge')
    judge.value = j
    const h = await http.get<{ ok: boolean; time: string }>('/health')
    health.value = h
  } catch {
    ElMessage.error('加载概览数据失败')
  } finally {
    loading.value = false
  }
  loadBackups()
})
</script>

<template>
  <div v-loading="loading">
    <el-row v-if="data" :gutter="16">
      <el-col :span="6">
        <div class="card">
          <div class="num">{{ data.users }}</div>
          <div class="label">总用户数</div>
        </div>
      </el-col>
      <el-col :span="6">
        <div class="card">
          <div class="num primary">{{ data.problems }}</div>
          <div class="label">题目数</div>
        </div>
      </el-col>
      <el-col :span="6">
        <div class="card">
          <div class="num warning">{{ data.submissions }}</div>
          <div class="label">总提交数</div>
        </div>
      </el-col>
      <el-col :span="6">
        <div class="card">
          <div class="num success">{{ data.accepted }}</div>
          <div class="label">通过提交</div>
        </div>
      </el-col>
    </el-row>

    <el-card shadow="never" style="margin-top: 16px">
      <template #header>
        <div class="card-head">
          <span>
            判题队列
            <el-tag
              v-if="health"
              :type="health.ok ? 'success' : 'danger'"
              size="small"
              style="margin-left: 8px"
            >
              后端 {{ health.ok ? '正常' : '异常' }}
            </el-tag>
          </span>
          <el-button size="small" :loading="exporting" @click="exportProblems">
            导出题库 JSON
          </el-button>
          <el-button size="small" @click="openAiReport">AI 运营报告</el-button>
        </div>
      </template>
      <el-row :gutter="16">
        <el-col :span="12">
          <div class="card">
            <div class="num warning">{{ judge?.pending ?? 0 }}</div>
            <div class="label">待评测</div>
          </div>
        </el-col>
        <el-col :span="12">
          <div class="card">
            <div class="num primary">{{ judge?.judging ?? 0 }}</div>
            <div class="label">评测中</div>
          </div>
        </el-col>
      </el-row>
    </el-card>

    <el-card shadow="never" style="margin-top: 16px">
      <template #header>角色分布</template>
      <el-table v-if="data" :data="data.roleCounts">
        <el-table-column label="角色" width="200">
          <template #default="{ row }">{{ roleLabel[row.role] || row.role }}</template>
        </el-table-column>
        <el-table-column prop="cnt" label="数量" />
      </el-table>
    </el-card>

    <el-card shadow="never" style="margin-top: 16px">
      <template #header>
        <div class="card-head">
          <span>数据备份（每日自动备份，保留最近 7 份）</span>
          <el-button size="small" type="primary" :loading="backupRunning" @click="runBackup">
            立即备份
          </el-button>
        </div>
      </template>
      <el-table :data="backups" v-loading="backupLoading" size="small">
        <el-table-column prop="name" label="备份文件" min-width="260" />
        <el-table-column label="大小" width="120">
          <template #default="{ row }">{{ (row.size / 1024).toFixed(1) }} KB</template>
        </el-table-column>
        <el-table-column prop="createdAt" label="时间" width="200" />
      </el-table>
      <el-empty
        v-if="!backupLoading && !backups.length"
        description="暂无备份，点击「立即备份」创建"
        :image-size="60"
      />
    </el-card>

    <el-dialog v-model="aiVisible" title="AI 平台运营报告" width="780px" top="6vh">
      <div v-loading="aiLoading" class="ai-body">
        <MarkdownRenderer v-if="aiContent" :content="aiContent" />
        <el-empty v-else description="AI 正在思考，请稍候..." :image-size="60" />
      </div>
    </el-dialog>
  </div>
</template>

<style scoped>
.card {
  background: #fff;
  border-radius: 8px;
  padding: 24px;
  text-align: center;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.05);
}
.num {
  font-size: 40px;
  font-weight: 700;
  color: #303133;
}
.num.primary {
  color: #409eff;
}
.num.warning {
  color: #e6a23c;
}
.num.success {
  color: #67c23a;
}
.label {
  color: #909399;
  margin-top: 8px;
}
.card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.ai-body {
  min-height: 240px;
  max-height: 56vh;
  overflow-y: auto;
}
</style>
