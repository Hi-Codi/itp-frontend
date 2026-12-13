<script setup lang="ts">
import { reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { useRoute, useRouter } from 'vue-router'

import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()
const loading = ref(false)
const form = reactive({ username: '', password: '' })

const homeByRole: Record<string, string> = {
  student: '/student/problems',
  teacher: '/teacher/problems',
  admin: '/admin/overview',
}

async function handleLogin() {
  if (!form.username || !form.password) {
    ElMessage.warning('请输入用户名和密码')
    return
  }
  loading.value = true
  try {
    await auth.login(form.username, form.password)
    ElMessage.success('登录成功')
    const redirect = (route.query.redirect as string) || homeByRole[auth.role] || '/'
    router.push(redirect)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <el-form :model="form" label-position="top" @submit.prevent="handleLogin">
    <el-form-item label="用户名">
      <el-input v-model="form.username" placeholder="请输入用户名" size="large" />
    </el-form-item>
    <el-form-item label="密码">
      <el-input
        v-model="form.password"
        type="password"
        show-password
        placeholder="请输入密码"
        size="large"
        @keyup.enter="handleLogin"
      />
    </el-form-item>
    <el-button
      type="primary"
      size="large"
      style="width: 100%"
      :loading="loading"
      @click="handleLogin"
    >
      登录
    </el-button>
    <div class="foot">账号由管理员统一分配</div>
  </el-form>
</template>

<style scoped>
.foot {
  margin-top: 16px;
  text-align: center;
  font-size: 14px;
  color: #909399;
}
</style>
