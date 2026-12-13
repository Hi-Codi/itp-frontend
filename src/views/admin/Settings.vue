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

// ---- AI 智能服务配置 ----
interface AiConfigResp {
  baseUrl: string
  model: string
  enabled: boolean
  apiKeySet: boolean
}
const aiLoading = ref(false)
const aiSaving = ref(false)
const aiTesting = ref(false)
const aiTestResult = ref<{ ok: boolean; message: string } | null>(null)
const aiForm = reactive({ baseUrl: '', apiKey: '', model: '', enabled: false })

async function fetchAiConfig() {
  aiLoading.value = true
  try {
    const data = await http.get<AiConfigResp>('/ai/config')
    aiForm.baseUrl = data.baseUrl
    aiForm.model = data.model
    aiForm.enabled = data.enabled
    if (!data.apiKeySet) aiForm.apiKey = ''
  } finally {
    aiLoading.value = false
  }
}

async function saveAiConfig() {
  aiSaving.value = true
  try {
    await http.put('/ai/config', {
      baseUrl: aiForm.baseUrl,
      apiKey: aiForm.apiKey,
      model: aiForm.model,
      enabled: aiForm.enabled,
    })
    if (aiForm.enabled) {
      ElMessage.success('AI 配置已保存并启用')
    } else {
      ElMessage.warning('已保存，但「启用 AI 功能」未开启，各端 AI 入口仍会提示未启用')
    }
    aiTestResult.value = null
    aiForm.apiKey = ''
    fetchAiConfig()
  } finally {
    aiSaving.value = false
  }
}

async function testAiConfig() {
  aiTesting.value = true
  aiTestResult.value = null
  try {
    const data = await http.post<{ ok: boolean; reply: string; enabled?: boolean }>('/ai/test', {
      baseUrl: aiForm.baseUrl,
      apiKey: aiForm.apiKey || undefined,
      model: aiForm.model,
    })
    const msg =
      data.enabled === false
        ? `连接成功：${data.reply}（注意：AI 功能尚未启用，请打开下方开关并保存后生效）`
        : `连接成功：${data.reply}`
    aiTestResult.value = { ok: true, message: msg }
  } catch (e: any) {
    aiTestResult.value = { ok: false, message: e?.message || '连接失败' }
  } finally {
    aiTesting.value = false
  }
}

// ---- 洛谷远程评测 ----
interface LgConfigResp {
  enabled: boolean
  baseUrl: string
  tokenSet: boolean
}
const lgLoading = ref(false)
const lgSaving = ref(false)
const lgTesting = ref(false)
const lgTestResult = ref<{ ok: boolean; message: string } | null>(null)
const lgForm = reactive({ enabled: false, token: '', baseUrl: '' })

async function fetchLgConfig() {
  lgLoading.value = true
  try {
    const data = await http.get<LgConfigResp>('/lg/config')
    lgForm.enabled = data.enabled
    lgForm.baseUrl = data.baseUrl
    if (!data.tokenSet) lgForm.token = ''
  } finally {
    lgLoading.value = false
  }
}

async function saveLgConfig() {
  lgSaving.value = true
  try {
    await http.put('/lg/config', {
      enabled: lgForm.enabled,
      token: lgForm.token,
      baseUrl: lgForm.baseUrl,
    })
    if (lgForm.enabled) ElMessage.success('洛谷远程评测已保存并启用')
    else ElMessage.warning('已保存，但洛谷远程评测未启用')
    lgTestResult.value = null
    lgForm.token = ''
    fetchLgConfig()
  } finally {
    lgSaving.value = false
  }
}

async function testLgConfig() {
  lgTesting.value = true
  lgTestResult.value = null
  try {
    const data = await http.post<{ ok: boolean; status: number }>('/lg/test', {
      token: lgForm.token || undefined,
      baseUrl: lgForm.baseUrl,
    })
    lgTestResult.value = { ok: true, message: `鉴权通过（HTTP ${data.status}）` }
  } catch (e: any) {
    lgTestResult.value = { ok: false, message: e?.message || '连接失败' }
  } finally {
    lgTesting.value = false
  }
}

onMounted(() => {
  fetchConfigs()
  fetchAiConfig()
  fetchLgConfig()
})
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

  <el-card shadow="never" style="margin-top: 16px" v-loading="aiLoading">
    <template #header>AI 智能服务（OpenAI 兼容接口）</template>
    <el-form label-width="130px" style="max-width: 660px">
      <el-form-item label="接口地址 baseURL">
        <el-input v-model="aiForm.baseUrl" placeholder="https://api.deepseek.com/v1" />
        <div class="hint">OpenAI 兼容接口地址，兼容 DeepSeek / 通义千问 / 本地 Ollama 等</div>
      </el-form-item>
      <el-form-item label="API Key">
        <el-input
          v-model="aiForm.apiKey"
          type="password"
          show-password
          placeholder="粘贴 API Key（留空表示不修改）"
        />
        <div class="hint">仅保存在服务端，不会明文回显</div>
      </el-form-item>
      <el-form-item label="模型名">
        <el-input v-model="aiForm.model" placeholder="deepseek-chat" />
      </el-form-item>
      <el-form-item label="启用 AI 功能">
        <el-switch v-model="aiForm.enabled" />
        <div class="hint">关闭后各端 AI 入口将提示未启用</div>
      </el-form-item>
      <el-form-item>
        <el-button :loading="aiTesting" @click="testAiConfig">测试连接</el-button>
        <el-button type="primary" :loading="aiSaving" @click="saveAiConfig">保存 AI 配置</el-button>
      </el-form-item>
      <el-form-item v-if="aiTestResult">
        <el-alert
          :type="aiTestResult.ok ? 'success' : 'error'"
          :title="aiTestResult.ok ? `连接成功：${aiTestResult.message}` : aiTestResult.message"
          :closable="false"
        />
      </el-form-item>
    </el-form>
  </el-card>

  <el-card shadow="never" style="margin-top: 16px" v-loading="lgLoading">
    <template #header>洛谷远程评测（LGAPI，手动开启）</template>
    <el-form label-width="130px" style="max-width: 660px">
      <el-form-item label="启用洛谷评测">
        <el-switch v-model="lgForm.enabled" />
        <div class="hint">开启后，绑定洛谷 PID 的题目提交将走洛谷远程评测，其余走本地判题</div>
      </el-form-item>
      <el-form-item label="OpenApp Token">
        <el-input
          v-model="lgForm.token"
          type="password"
          show-password
          placeholder="形如 user:pass（留空表示不修改）"
        />
        <div class="hint">洛谷开放平台 OpenApp Token，仅保存在服务端，不回显</div>
      </el-form-item>
      <el-form-item label="接口地址">
        <el-input v-model="lgForm.baseUrl" placeholder="https://open-v1.lgapi.cn" />
      </el-form-item>
      <el-form-item>
        <el-button :loading="lgTesting" @click="testLgConfig">测试连接</el-button>
        <el-button type="primary" :loading="lgSaving" @click="saveLgConfig">保存配置</el-button>
      </el-form-item>
      <el-form-item v-if="lgTestResult">
        <el-alert
          :type="lgTestResult.ok ? 'success' : 'error'"
          :title="lgTestResult.message"
          :closable="false"
        />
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
