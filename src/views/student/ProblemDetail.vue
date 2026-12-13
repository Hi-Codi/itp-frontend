<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useRoute, useRouter } from 'vue-router'

import http from '@/api/http'
import CodeEditor from '@/components/CodeEditor.vue'
import MarkdownRenderer from '@/components/MarkdownRenderer.vue'
import { useAuthStore } from '@/stores/auth'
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
  hiddenCaseCount: number
  isFavorite?: boolean
  isWrong?: boolean
  acCount?: number
}

const route = useRoute()
const router = useRouter()
const problemId = Number(route.params.id)

const auth = useAuthStore()
const myUserId = computed(() => auth.user?.id)
const isAdmin = computed(() => auth.role === 'admin')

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

const defaultJava = `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        // 在这里编写你的代码
    }
}`

const defaultGo = `package main

import "fmt"

func main() {
    // 在这里编写你的代码
}`

const sampleCases = computed(() => {
  const list = problem.value?.testCases.filter((t) => t.isSample) ?? []
  if (list.length) return list
  // 兼容旧题目：只有 sampleInput/sampleOutput，没有样例测试点
  if (problem.value?.sampleInput || problem.value?.sampleOutput) {
    return [
      {
        id: -1,
        input: problem.value.sampleInput,
        expectedOutput: problem.value.sampleOutput,
        isSample: true,
      },
    ]
  }
  return []
})

onMounted(async () => {
  loading.value = true
  try {
    const data = await http.get<Problem>(`/problems/${problemId}`)
    problem.value = data
    code.value = defaultCpp
  } finally {
    loading.value = false
  }
  loadSolutions()
})

function changeLanguage(lang: string) {
  language.value = lang
  if (lang === 'python') code.value = defaultPython
  else if (lang === 'java') code.value = defaultJava
  else if (lang === 'go') code.value = defaultGo
  else code.value = defaultCpp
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

// ---- 题解讨论区 ----
interface Solution {
  id: number
  userId: number
  content: string
  createdAt: string
  authorName: string
  likeCount: number
  commentCount: number
  liked: boolean
}
interface SolutionComment {
  id: number
  content: string
  createdAt: string
  authorName: string
}
const solutions = ref<Solution[]>([])
const solutionsLoading = ref(false)
const solutionDialog = ref(false)
const editingSolutionId = ref<number | null>(null)
const solutionContent = ref('')
const solutionSaving = ref(false)
const commentsVisible = ref<number | null>(null)
const comments = ref<SolutionComment[]>([])
const commentInput = ref('')
const commentSending = ref(false)

async function loadSolutions() {
  solutionsLoading.value = true
  try {
    solutions.value = await http.get<Solution[]>(`/solutions/problem/${problemId}`)
  } finally {
    solutionsLoading.value = false
  }
}

function openSolutionCreate() {
  editingSolutionId.value = null
  solutionContent.value = ''
  solutionDialog.value = true
}

function openSolutionEdit(s: Solution) {
  editingSolutionId.value = s.id
  solutionContent.value = s.content
  solutionDialog.value = true
}

async function saveSolution() {
  if (!solutionContent.value.trim()) return ElMessage.warning('请输入题解内容')
  solutionSaving.value = true
  try {
    if (editingSolutionId.value) {
      await http.patch(`/solutions/${editingSolutionId.value}`, { content: solutionContent.value })
    } else {
      await http.post('/solutions', { problemId, content: solutionContent.value })
    }
    ElMessage.success('已保存')
    solutionDialog.value = false
    loadSolutions()
  } finally {
    solutionSaving.value = false
  }
}

async function deleteSolution(s: Solution) {
  await ElMessageBox.confirm('确定删除该题解？', '删除确认', { type: 'warning' })
  await http.delete(`/solutions/${s.id}`)
  ElMessage.success('已删除')
  loadSolutions()
}

async function toggleLike(s: Solution) {
  const data = await http.post<{ liked: boolean }>(`/solutions/${s.id}/like`)
  s.liked = data.liked
  s.likeCount += data.liked ? 1 : -1
}

async function toggleComments(s: Solution) {
  if (commentsVisible.value === s.id) {
    commentsVisible.value = null
    return
  }
  commentsVisible.value = s.id
  comments.value = await http.get<SolutionComment[]>(`/solutions/${s.id}/comments`)
}

async function sendComment(s: Solution) {
  const content = commentInput.value.trim()
  if (!content) return
  commentSending.value = true
  try {
    await http.post(`/solutions/${s.id}/comments`, { content })
    commentInput.value = ''
    s.commentCount += 1
    comments.value = await http.get<SolutionComment[]>(`/solutions/${s.id}/comments`)
  } finally {
    commentSending.value = false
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

          <div v-if="problem.hiddenCaseCount > 0" class="hide-tip">
            该题另有 {{ problem.hiddenCaseCount }} 组评测数据。
          </div>

          <el-divider />
          <div class="solutions-head">
            <h3>题解（{{ solutions.length }}）</h3>
            <el-button size="small" type="primary" plain @click="openSolutionCreate"
              >发布题解</el-button
            >
          </div>
          <div v-loading="solutionsLoading" class="solutions">
            <el-empty
              v-if="!solutionsLoading && !solutions.length"
              description="暂无题解，快来发布第一个吧"
              :image-size="60"
            />
            <div v-for="s in solutions" :key="s.id" class="solution-card">
              <div class="solution-head">
                <span class="author">{{ s.authorName }}</span>
                <span class="time">{{ s.createdAt.slice(0, 16).replace('T', ' ') }}</span>
                <span class="spacer" />
                <el-button
                  size="small"
                  text
                  :type="s.liked ? 'warning' : 'default'"
                  @click="toggleLike(s)"
                >
                  👍 {{ s.likeCount }}
                </el-button>
                <el-button size="small" text @click="toggleComments(s)"
                  >💬 {{ s.commentCount }}</el-button
                >
                <el-button
                  v-if="s.userId === myUserId || isAdmin"
                  size="small"
                  text
                  @click="openSolutionEdit(s)"
                  >编辑</el-button
                >
                <el-button
                  v-if="s.userId === myUserId || isAdmin"
                  size="small"
                  text
                  type="danger"
                  @click="deleteSolution(s)"
                  >删除</el-button
                >
              </div>
              <MarkdownRenderer :content="s.content" />
              <div v-if="commentsVisible === s.id" class="comments">
                <div v-for="cm in comments" :key="cm.id" class="comment-item">
                  <b>{{ cm.authorName }}</b>
                  <span class="comment-text">{{ cm.content }}</span>
                  <span class="time">{{ cm.createdAt.slice(0, 16).replace('T', ' ') }}</span>
                </div>
                <div class="comment-input">
                  <el-input
                    v-model="commentInput"
                    placeholder="写评论...（回车发送）"
                    @keyup.enter="sendComment(s)"
                  />
                  <el-button type="primary" :loading="commentSending" @click="sendComment(s)"
                    >评论</el-button
                  >
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="editor-panel">
          <div class="editor-toolbar">
            <el-radio-group v-model="language" @change="changeLanguage">
              <el-radio-button value="cpp">C++</el-radio-button>
              <el-radio-button value="python">Python</el-radio-button>
              <el-radio-button value="java">Java</el-radio-button>
              <el-radio-button value="go">Go</el-radio-button>
              <el-radio-button value="rust">Rust</el-radio-button>
              <el-radio-button value="pascal">Pascal</el-radio-button>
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

    <el-dialog
      v-model="solutionDialog"
      :title="editingSolutionId ? '编辑题解' : '发布题解'"
      width="720px"
      top="6vh"
    >
      <el-input
        v-model="solutionContent"
        type="textarea"
        :rows="10"
        placeholder="支持 Markdown，可包含代码块"
      />
      <template #footer>
        <el-button @click="solutionDialog = false">取消</el-button>
        <el-button type="primary" :loading="solutionSaving" @click="saveSolution">保存</el-button>
      </template>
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
  flex-wrap: wrap;
  gap: 8px;
}
.editor-toolbar :deep(.el-radio-group) {
  flex: 1;
  min-width: 0;
  white-space: nowrap;
  overflow-x: auto;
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
.solutions-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.solution-card {
  border: 1px solid #ebeef5;
  border-radius: 6px;
  padding: 12px;
  margin-bottom: 12px;
}
.solution-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}
.solution-head .author {
  font-weight: 600;
}
.solution-head .time {
  color: #909399;
  font-size: 12px;
}
.solution-head .spacer {
  flex: 1;
}
.comments {
  margin-top: 10px;
  border-top: 1px dashed #ebeef5;
  padding-top: 8px;
}
.comment-item {
  display: flex;
  gap: 8px;
  align-items: baseline;
  margin-bottom: 6px;
  font-size: 13px;
}
.comment-item .comment-text {
  flex: 1;
}
.comment-item .time {
  color: #909399;
  font-size: 12px;
  white-space: nowrap;
}
.comment-input {
  display: flex;
  gap: 8px;
  margin-top: 8px;
}
</style>
