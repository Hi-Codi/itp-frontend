<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'

import http from '@/api/http'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()

const roleLabel: Record<string, string> = {
  student: '学生',
  teacher: '教师',
  admin: '管理员',
}

const profileForm = reactive({ name: '', email: '' })
const pwdForm = reactive({ oldPassword: '', newPassword: '', confirm: '' })
const savingProfile = ref(false)
const savingPwd = ref(false)

onMounted(() => {
  profileForm.name = auth.user?.name ?? ''
  profileForm.email = auth.user?.email ?? ''
})

async function saveProfile() {
  savingProfile.value = true
  try {
    const data = await http.patch<{ name: string; email: string }>('/auth/me', {
      name: profileForm.name,
      email: profileForm.email,
    })
    if (auth.user) {
      auth.user = { ...auth.user, name: data.name, email: data.email }
      localStorage.setItem('hicodi_user', JSON.stringify(auth.user))
    }
    ElMessage.success('个人资料已保存')
  } finally {
    savingProfile.value = false
  }
}

async function changePassword() {
  if (!pwdForm.oldPassword) {
    ElMessage.warning('请输入原密码')
    return
  }
  if (pwdForm.newPassword.length < 6) {
    ElMessage.warning('新密码至少 6 位')
    return
  }
  if (pwdForm.newPassword !== pwdForm.confirm) {
    ElMessage.warning('两次输入的新密码不一致')
    return
  }
  savingPwd.value = true
  try {
    await http.post('/auth/change-password', {
      oldPassword: pwdForm.oldPassword,
      newPassword: pwdForm.newPassword,
    })
    ElMessage.success('密码已修改')
    Object.assign(pwdForm, { oldPassword: '', newPassword: '', confirm: '' })
  } finally {
    savingPwd.value = false
  }
}
</script>

<template>
  <div class="profile-form">
    <el-card shadow="never">
      <template #header>个人资料</template>
      <el-form :model="profileForm" label-width="80px" class="form">
        <el-form-item label="用户名">
          <el-input :model-value="auth.user?.username" disabled />
        </el-form-item>
        <el-form-item label="角色">
          <el-tag>{{ roleLabel[auth.role] || auth.role }}</el-tag>
        </el-form-item>
        <el-form-item label="姓名">
          <el-input v-model="profileForm.name" />
        </el-form-item>
        <el-form-item label="邮箱">
          <el-input v-model="profileForm.email" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :loading="savingProfile" @click="saveProfile"
            >保存资料</el-button
          >
        </el-form-item>
      </el-form>
    </el-card>

    <el-card shadow="never" class="card">
      <template #header>修改密码</template>
      <el-form :model="pwdForm" label-width="90px" class="form">
        <el-form-item label="原密码">
          <el-input v-model="pwdForm.oldPassword" type="password" show-password />
        </el-form-item>
        <el-form-item label="新密码">
          <el-input
            v-model="pwdForm.newPassword"
            type="password"
            show-password
            placeholder="至少 6 位"
          />
        </el-form-item>
        <el-form-item label="确认新密码">
          <el-input v-model="pwdForm.confirm" type="password" show-password />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :loading="savingPwd" @click="changePassword"
            >修改密码</el-button
          >
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<style scoped>
.profile-form {
  max-width: 560px;
}
.card {
  margin-top: 16px;
}
.form {
  max-width: 460px;
}
</style>
