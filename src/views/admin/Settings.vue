<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'

import http from '@/api/http'
import ImageUpload from '@/components/ImageUpload.vue'

interface ConfigDef {
  key: string
  label: string
  type: 'text' | 'textarea' | 'image'
  default: string
  hint?: string
}

// 所有可配置项（后续新增配置项只需在此追加）
const CONFIGS = [
  {
    key: 'site_name',
    label: '站点名称',
    type: 'text',
    default: '嗨扣迪',
    hint: '显示在侧边栏、登录页与浏览器标签标题',
  },
  {
    key: 'site_logo',
    label: '站点 Logo',
    type: 'image',
    default: '',
    hint: '上传图片或填写图片 URL，留空则显示站点名称',
  },
  {
    key: 'site_announcement',
    label: '站点公告',
    type: 'textarea',
    default: '',
    hint: '平台公告内容',
  },
] as const satisfies readonly ConfigDef[]

type ConfigForm = Record<(typeof CONFIGS)[number]['key'], string>

const loading = ref(false)
const saving = ref(false)
const form = reactive<ConfigForm>({} as ConfigForm)
const announceForm = reactive({ title: '', content: '' })
const publishing = ref(false)

async function publishAnnounce() {
  if (!announceForm.title) {
    ElMessage.warning('请填写公告标题')
    return
  }
  publishing.value = true
  try {
    const data = await http.post<{ sent: number }>('/notifications/broadcast', announceForm)
    ElMessage.success(`公告已发送给 ${data.sent} 位用户`)
    announceForm.title = ''
    announceForm.content = ''
  } finally {
    publishing.value = false
  }
}

async function fetchConfigs() {
  loading.value = true
  try {
    const list = await http.get<{ key: string; value: string }[]>('/settings')
    const map: Record<string, string> = {}
    for (const item of list) map[item.key] = item.value
    for (const def of CONFIGS) {
      form[def.key] = map[def.key] ?? def.default
    }
  } finally {
    loading.value = false
  }
}

async function save() {
  saving.value = true
  try {
    for (const def of CONFIGS) {
      await http.put(`/settings/${encodeURIComponent(def.key)}`, {
        value: form[def.key] ?? '',
      })
    }
    ElMessage.success('系统配置已保存')
  } finally {
    saving.value = false
  }
}

onMounted(fetchConfigs)
</script>

<template>
  <el-card shadow="never" v-loading="loading">
    <template #header>系统配置</template>
    <el-form :model="form" label-width="110px" style="max-width: 640px">
      <el-form-item v-for="def in CONFIGS" :key="def.key" :label="def.label">
        <div class="field">
          <ImageUpload v-if="def.type === 'image'" v-model="form[def.key]" />
          <el-input
            v-else-if="def.type === 'textarea'"
            v-model="form[def.key]"
            type="textarea"
            :rows="4"
            :placeholder="def.default"
          />
          <el-input v-else v-model="form[def.key]" :placeholder="def.default" />
          <div v-if="def.hint" class="hint">{{ def.hint }}</div>
        </div>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" :loading="saving" @click="save">保存配置</el-button>
      </el-form-item>
    </el-form>
  </el-card>

  <el-card shadow="never" style="margin-top: 16px">
    <template #header>发布公告</template>
    <el-form :model="announceForm" label-width="110px" style="max-width: 640px">
      <el-form-item label="公告标题">
        <el-input v-model="announceForm.title" placeholder="公告标题" />
      </el-form-item>
      <el-form-item label="公告内容">
        <el-input
          v-model="announceForm.content"
          type="textarea"
          :rows="4"
          placeholder="公告内容（选填）"
        />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" :loading="publishing" @click="publishAnnounce">
          发布公告（发送给全部用户）
        </el-button>
      </el-form-item>
    </el-form>
  </el-card>
</template>

<style scoped>
.field {
  width: 100%;
}
.hint {
  color: #909399;
  font-size: 13px;
  line-height: 1.4;
  margin-top: 4px;
}
</style>
