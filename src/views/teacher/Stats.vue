<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'

import http from '@/api/http'

interface StudentStats {
  submissions: number
  accepted: number
  solvedProblems: number
}

const studentId = ref<number | null>(null)
const loading = ref(false)
const stats = ref<StudentStats | null>(null)

async function query() {
  if (!studentId.value) {
    ElMessage.warning('请输入学生 ID')
    return
  }
  loading.value = true
  try {
    const data = await http.get<StudentStats>(`/stats/student/${studentId.value}`)
    stats.value = data
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <el-card shadow="never">
    <div class="search">
      <el-input-number v-model="studentId" :min="1" placeholder="学生 ID" style="width: 180px" />
      <el-button type="primary" :loading="loading" @click="query">查询统计</el-button>
    </div>

    <el-row v-if="stats" :gutter="16" class="cards">
      <el-col :span="8">
        <div class="stat">
          <div class="num">{{ stats.submissions }}</div>
          <div class="label">总提交</div>
        </div>
      </el-col>
      <el-col :span="8">
        <div class="stat">
          <div class="num success">{{ stats.accepted }}</div>
          <div class="label">通过提交</div>
        </div>
      </el-col>
      <el-col :span="8">
        <div class="stat">
          <div class="num primary">{{ stats.solvedProblems }}</div>
          <div class="label">已通过题目</div>
        </div>
      </el-col>
    </el-row>
    <el-empty v-else description="请输入学生 ID 查询其做题统计" />
  </el-card>
</template>

<style scoped>
.search {
  display: flex;
  gap: 12px;
  align-items: center;
  margin-bottom: 24px;
}
.cards {
  margin-top: 8px;
}
.stat {
  text-align: center;
  padding: 20px 0;
  background: #f5f7fa;
  border-radius: 8px;
}
.num {
  font-size: 36px;
  font-weight: 700;
  color: #303133;
}
.num.success {
  color: #67c23a;
}
.num.primary {
  color: #409eff;
}
.label {
  color: #909399;
  margin-top: 4px;
}
</style>
