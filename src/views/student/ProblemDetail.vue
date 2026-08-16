<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { useRoute, useRouter } from 'vue-router'

import http from '@/api/http'
import CodeEditor from '@/components/CodeEditor.vue'
import MarkdownRenderer from '@/components/MarkdownRenderer.vue'
import { diffTag } from '@/utils/difficulty'

interface TestCase {
  id: number
  input: string
  expectedOutput: string
  isSample: boolean
}

interface Problem {
  id: number
  title: string
  description: string
  inputDesc: string
  outputDesc: string
  sampleInput: string
  sampleOutput: string
  hint: string
  difficulty: number
  tags: string[]
  timeLimit: number
  memoryLimit: number
  testCases: TestCase[]
  isFavorite?: boolean
  isWrong?: boolean
  acCount?: number
}

const route = useRoute()
const router = useRouter()
const problemId = Number(route.params.id)

const loading = ref(false)
const submitting = ref(false)
const problem = ref<Problem | null>(null)
const language = ref('cpp')
const code = ref('')

const defaultCpp = `#include <iostream>
using namespace std;

int main() {
    // 在这里编写你的代码
    return 0;
}`

const defaultPython = `# 在这里编写你的代码
`

const sampleCases = computed(() => problem.value?.testCases.filter((t) => t.isSample) ?? [])
const hiddenCases = computed(() => problem.value?.testCases.filter((t) => !t.isSample) ?? [])

onMounted(async () => {
  loading.value = true
  try {
    const data = await http.get<Problem>(`/problems/${problemId}`)
    problem.value = data
    code.value = defaultCpp
  } finally {
    loading.value = false
  }
})

function changeLanguage(lang: string) {
  language.value = lang
  code.value = lang === 'python' ? defaultPython : defaultCpp
}

async function toggleFavorite() {
  if (!problem.value) return
  const data = await http.post<{ isFavorite: boolean }>(`/problems/${problemId}/favorite`)
  problem.value.isFavorite = data.isFavorite
  ElMessage.success(data.isFavorite ? '已收藏' : '已取消收藏')
}

async function toggleWrong() {
  if (!problem.value) return
  const data = await http.post<{ isWrong: boolean }>(`/problems/${problemId}/wrong`)
  problem.value.isWrong = data.isWrong
  ElMessage.success(data.isWrong ? '已标记为错题' : '已取消错题标记')
}

async function handleSubmit() {
  if (!code.value.trim()) {
    ElMessage.warning('请先编写代码')
    return
  }
  submitting.value = true
  try {
    const data = await http.post<{ id: number }>('/submissions', {
      problemId,
      language: language.value,
      code: code.value,
    })
    ElMessage.success('提交成功，正在评测...')
    router.push(`/student/submissions/${data.id}`)
  } finally {
    submitting.value = false
  }
}

// ---- AI 学习助手 ----
const aiVisible = ref(false)
const aiLoading = ref(false)
const aiContent = ref('')
const aiQuestion = ref('')
const aiAsking = ref(false)

async function openAi() {
  aiVisible.value = true
  if (!aiContent.value) await aiExplain()
}

async function aiExplain() {
  aiLoading.value = true
  try {
    const data = await http.post<{ content: string }>('/ai/explain', { problemId })
    aiContent.value = data.content
  } catch (e: any) {
    ElMessage.error(e?.message || 'AI 服务暂不可用')
  } finally {
    aiLoading.value = false
  }
}

async function aiAsk() {
  const q = aiQuestion.value.trim()
  if (!q) return
  aiAsking.value = true
  try {
    const data = await http.post<{ content: string }>('/ai/chat', { problemId, question: q })
    aiContent.value += `\n\n---\n\n**你的提问：** ${q}\n\n${data.content}`
    aiQuestion.value = ''
  } catch (e: any) {
    ElMessage.error(e?.message || 'AI 服务暂不可用')
  } finally {
    aiAsking.value = false
  }
}
</script>

<template>
  <div v-loading="loading">
    <template v-if="problem">
      <div class="problem-layout">
        <div class="desc-panel">
          <div class="problem-head">
            <h2>{{ problem.id }}. {{ problem.title }}</h2>
            <div class="meta">
              <el-tag :type="diffTag(problem.difficulty).type" size="small">
                {{ diffTag(problem.difficulty).label }}
              </el-tag>
              <el-tag v-for="t in problem.tags" :key="t" size="small" type="info">
                {{ t }}
              </el-tag>
              <el-button
                size="small"
                :type="problem.isFavorite ? 'warning' : 'default'"
                plain
                @click="toggleFavorite"
              >
                {{ problem.isFavorite ? '★ 已收藏' : '☆ 收藏' }}
              </el-button>
              <el-button
                size="small"
                :type="problem.isWrong ? 'danger' : 'default'"
                plain
                @click="toggleWrong"
              >
                {{ problem.isWrong ? '已标错题' : '标为错题' }}
              </el-button>
              <el-button size="small" type="primary" plain @click="openAi">AI 讲解</el-button>
              <span v-if="problem.acCount !== undefined" class="limit">
                {{ problem.acCount }} 人通过 · 时间限制 {{ problem.timeLimit }}ms · 内存限制
                {{ problem.memoryLimit }}MB
              </span>
            </div>
          </div>

          <el-divider />

          <h3>题目描述</h3>
          <MarkdownRenderer :content="problem.description" />

          <h3>输入格式</h3>
          <MarkdownRenderer :content="problem.inputDesc" />

          <h3>输出格式</h3>
          <MarkdownRenderer :content="problem.outputDesc" />

          <template v-if="sampleCases.length">
            <div v-for="(tc, idx) in sampleCases" :key="tc.id">
              <h3>样例输入 {{ idx + 1 }}</h3>
              <pre class="sample">{{ tc.input }}</pre>
              <h3>样例输出 {{ idx + 1 }}</h3>
              <pre class="sample">{{ tc.expectedOutput }}</pre>
            </div>
          </template>

          <template v-if="problem.hint">
            <h3>提示</h3>
            <MarkdownRenderer :content="problem.hint" />
          </template>

          <div v-if="hiddenCases.length" class="hide-tip">
            该题另有 {{ hiddenCases.length }} 组评测数据。
          </div>
        </div>

        <div class="editor-panel">
          <div class="editor-toolbar">
            <el-radio-group v-model="language" @change="changeLanguage">
              <el-radio-button value="cpp">C++</el-radio-button>
              <el-radio-button value="python">Python</el-radio-button>
            </el-radio-group>
            <el-button type="primary" :loading="submitting" @click="handleSubmit"
              >提交代码</el-button
            >
          </div>
          <CodeEditor v-model="code" :language="language" />
        </div>
      </div>
    </template>

    <el-dialog v-model="aiVisible" title="AI 学习助手" width="780px" top="6vh">
      <div v-loading="aiLoading" class="ai-body">
        <MarkdownRenderer v-if="aiContent" :content="aiContent" />
        <el-empty v-else description="AI 正在思考，请稍候..." :image-size="60" />
      </div>
      <div class="ai-ask">
        <el-input
          v-model="aiQuestion"
          placeholder="输入你想了解的问题，回车提问"
          @keyup.enter="aiAsk"
        />
        <el-button type="primary" :loading="aiAsking" @click="aiAsk">提问</el-button>
        <el-button :loading="aiLoading" @click="aiExplain">重新讲解</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<style scoped>
.problem-layout {
  display: flex;
  gap: 16px;
  height: calc(100vh - 140px);
}
.desc-panel {
  flex: 1;
  background: #fff;
  border-radius: 6px;
  padding: 16px 20px;
  overflow: auto;
}
.editor-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.editor-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.problem-head h2 {
  margin: 0 0 8px;
}
.meta {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.limit {
  color: #909399;
  font-size: 13px;
}
.content {
  color: #303133;
  line-height: 1.7;
  white-space: pre-wrap;
}
.sample {
  background: #f5f7fa;
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  padding: 10px 12px;
  white-space: pre-wrap;
}
.hide-tip {
  color: #909399;
  font-size: 13px;
  margin-top: 12px;
}
.ai-body {
  min-height: 240px;
  max-height: 56vh;
  overflow-y: auto;
  margin-bottom: 12px;
}
.ai-ask {
  display: flex;
  gap: 8px;
}
</style>
