<script setup lang="ts">
import { onMounted, ref } from 'vue'

import http from '@/api/http'
import UserProfileForm from '@/components/UserProfileForm.vue'

interface Stats {
  submissions: number
  accepted: number
  solvedProblems: number
}

const stats = ref<Stats | null>(null)
const loading = ref(false)

onMounted(async () => {
  loading.value = true
  try {
    const data = await http.get<Stats>('/stats/me')
    stats.value = data
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <el-row :gutter="16">
    <el-col :span="12">
      <UserProfileForm />
    </el-col>
    <el-col :span="12">
      <el-card shadow="never" v-loading="loading">
        <template #header>做题统计</template>
        <el-row v-if="stats" :gutter="16">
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
      </el-card>
    </el-col>
  </el-row>
</template>

<style scoped>
.stat {
  text-align: center;
  padding: 20px 0;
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
