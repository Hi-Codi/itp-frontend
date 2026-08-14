<script setup lang="ts">
import { onMounted, ref } from 'vue'

import http from '@/api/http'

interface Overview {
  users: number
  problems: number
  submissions: number
  accepted: number
  roleCounts: { role: string; cnt: number }[]
}

const data = ref<Overview | null>(null)
const loading = ref(false)

const roleLabel: Record<string, string> = {
  student: '学生',
  teacher: '教师',
  admin: '管理员',
}

onMounted(async () => {
  loading.value = true
  try {
    const d = await http.get<Overview>('/stats/overview')
    data.value = d
  } finally {
    loading.value = false
  }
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
      <template #header>角色分布</template>
      <el-table v-if="data" :data="data.roleCounts">
        <el-table-column label="角色" width="200">
          <template #default="{ row }">{{ roleLabel[row.role] || row.role }}</template>
        </el-table-column>
        <el-table-column prop="cnt" label="数量" />
      </el-table>
    </el-card>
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
</style>
