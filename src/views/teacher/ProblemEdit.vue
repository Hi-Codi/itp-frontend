<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { useRoute, useRouter } from 'vue-router'

import http from '@/api/http'
import MarkdownRenderer from '@/components/MarkdownRenderer.vue'
import { DIFF_LEVELS, diffLabel } from '@/utils/difficulty'

interface TestCase {
  id?: number
  input: string
  expectedOutput: string
  isSample: boolean
}

const route = useRoute()
const router = useRouter()
const id = route.params.id ? Number(route.params.id) : null

const loading = ref(false)
const saving = ref(false)
const tagOptions = ref<string[]>([])
const previewVisible = ref(false)
const previewContent = ref('')

function openPreview(content: string) {
  previewContent.value = content
  previewVisible.value = true
}

const form = reactive({
  title: '',
  description: '',
  inputDesc: '',
  outputDesc: '',
  sampleInput: '',
  sampleOutput: '',
  hint: '',
  difficulty: 1,
  tags: [] as string[],
  timeLimit: 1000,
  memoryLimit: 256,
  isPublic: false,
  lgPid: '',
})

const testCases = ref<TestCase[]>([])

onMounted(async () => {
  // 加载预定义标签（用于多选）
  http
    .get<{ id: number; name: string }[]>('/tags')
    .then((d) => {
      tagOptions.value = (Array.isArray(d) ? d : []).map((t) => t.name)
    })
    .catch(() => {
      tagOptions.value = []
    })
  if (id) {
    loading.value = true
    try {
      const data = await http.get<{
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
        isPublic: boolean
        lgPid: string
        testCases: TestCase[]
      }>(`/problems/${id}/manage`)
      Object.assign(form, {
        title: data.title,
        description: data.description,
        inputDesc: data.inputDesc,
        outputDesc: data.outputDesc,
        sampleInput: data.sampleInput,
        sampleOutput: data.sampleOutput,
        hint: data.hint,
        difficulty: data.difficulty,
        tags: data.tags ?? [],
        timeLimit: data.timeLimit,
        memoryLimit: data.memoryLimit,
        isPublic: data.isPublic,
        lgPid: data.lgPid ?? '',
      })
      testCases.value = data.testCases ?? []
    } finally {
      loading.value = false
    }
  }
})

async function save() {
  if (!form.title) {
    ElMessage.warning('请填写题目名称')
    return
  }
  saving.value = true
  try {
    let problemId = id
    if (id) {
      await http.patch(`/problems/${id}`, { ...form })
      problemId = id
    } else {
      const data = await http.post<{ id: number }>('/problems', { ...form })
      problemId = data.id
      router.replace(`/teacher/problem/edit/${data.id}`)
    }
    await saveTestCases(problemId as number)
    ElMessage.success('保存成功')
  } finally {
    saving.value = false
  }
}

async function saveTestCases(problemId: number) {
  for (const tc of testCases.value) {
    if (tc.id) {
      await http.patch(`/problems/test-cases/${tc.id}`, {
        input: tc.input,
        expectedOutput: tc.expectedOutput,
        isSample: tc.isSample,
      })
    } else {
      const created = await http.post<{ id: number }>(`/problems/${problemId}/test-cases`, {
        input: tc.input,
        expectedOutput: tc.expectedOutput,
        isSample: tc.isSample,
      })
      tc.id = created.id
    }
  }
}

function addTestCase() {
  testCases.value.push({ input: '', expectedOutput: '', isSample: false })
}

async function removeTestCase(index: number) {
  const tc = testCases.value[index]
  if (!tc) return
  if (tc.id) {
    await http.delete(`/problems/test-cases/${tc.id}`)
  }
  testCases.value.splice(index, 1)
  ElMessage.success('已删除该测试数据')
}

// ---- AI 推荐标签 ----
const aiTagLoading = ref(false)

async function aiSuggestTags() {
  if (!id) {
    ElMessage.warning('请先保存题目后再使用 AI 推荐标签')
    return
  }
  aiTagLoading.value = true
  try {
    const data = await http.post<{ content: string }>('/ai/tag-suggest', { problemId: id })
    const parsed = JSON.parse(data.content) as { tags?: string[] }
    const valid = parsed.tags ?? []
    if (!valid.length) return ElMessage.info('AI 未推荐出合适的标签')
    form.tags = [...new Set([...form.tags, ...valid])]
    ElMessage.success(`已添加 ${valid.length} 个推荐标签`)
  } catch (e: any) {
    ElMessage.error(e?.message || 'AI 服务暂不可用')
  } finally {
    aiTagLoading.value = false
  }
}
</script>

<template>
  <el-card shadow="never" v-loading="loading">
    <template #header>{{ id ? '编辑题目' : '新建题目' }}</template>

    <el-form :model="form" label-width="100px">
      <el-row :gutter="16">
        <el-col :span="14">
          <el-form-item label="题目标题">
            <el-input v-model="form.title" placeholder="请输入题目标题" />
          </el-form-item>
        </el-col>
        <el-col :span="5">
          <el-form-item label="难度">
            <el-select v-model="form.difficulty" style="width: 100%">
              <el-option
                v-for="lv in DIFF_LEVELS"
                :key="lv"
                :label="`${lv}（${diffLabel(lv)}）`"
                :value="lv"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="5">
          <el-form-item label="是否公开">
            <el-switch v-model="form.isPublic" />
          </el-form-item>
        </el-col>
      </el-row>

      <el-form-item label="标签">
        <div style="display: flex; gap: 8px; width: 100%">
          <el-select
            v-model="form.tags"
            multiple
            filterable
            allow-create
            default-first-option
            placeholder="从预定义标签中选择，或直接输入新标签后回车"
            style="flex: 1"
          >
            <el-option v-for="t in tagOptions" :key="t" :label="t" :value="t" />
          </el-select>
          <el-button :loading="aiTagLoading" @click="aiSuggestTags">AI 推荐标签</el-button>
        </div>
      </el-form-item>

      <el-form-item label="洛谷题目 PID">
        <el-input
          v-model="form.lgPid"
          placeholder="如 P1001（绑定后提交走洛谷远程评测，留空则本地评测）"
          maxlength="50"
        />
      </el-form-item>

      <el-form-item>
        <template #label
          >题目描述
          <el-link type="primary" @click="openPreview(form.description)">预览</el-link></template
        >
        <el-input v-model="form.description" type="textarea" :rows="4" />
      </el-form-item>
      <el-form-item>
        <template #label
          >输入格式
          <el-link type="primary" @click="openPreview(form.inputDesc)">预览</el-link></template
        >
        <el-input v-model="form.inputDesc" type="textarea" :rows="2" />
      </el-form-item>
      <el-form-item>
        <template #label
          >输出格式
          <el-link type="primary" @click="openPreview(form.outputDesc)">预览</el-link></template
        >
        <el-input v-model="form.outputDesc" type="textarea" :rows="2" />
      </el-form-item>
      <el-form-item label="样例输入">
        <el-input v-model="form.sampleInput" type="textarea" :rows="2" />
      </el-form-item>
      <el-form-item label="样例输出">
        <el-input v-model="form.sampleOutput" type="textarea" :rows="2" />
      </el-form-item>
      <el-form-item>
        <template #label
          >提示 <el-link type="primary" @click="openPreview(form.hint)">预览</el-link></template
        >
        <el-input v-model="form.hint" type="textarea" :rows="2" />
      </el-form-item>

      <el-row :gutter="16">
        <el-col :span="8">
          <el-form-item label="时间限制(ms)">
            <el-input-number v-model="form.timeLimit" :min="100" :max="30000" :step="100" />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="内存限制(MB)">
            <el-input-number v-model="form.memoryLimit" :min="16" :max="1024" :step="16" />
          </el-form-item>
        </el-col>
      </el-row>

      <el-divider content-position="left">测试数据（评测时按此数据判定）</el-divider>

      <el-table :data="testCases" size="small">
        <el-table-column label="输入" min-width="220">
          <template #default="{ row }">
            <el-input v-model="row.input" type="textarea" :rows="2" placeholder="输入数据" />
          </template>
        </el-table-column>
        <el-table-column label="期望输出" min-width="220">
          <template #default="{ row }">
            <el-input
              v-model="row.expectedOutput"
              type="textarea"
              :rows="2"
              placeholder="期望输出"
            />
          </template>
        </el-table-column>
        <el-table-column label="样例" width="100">
          <template #default="{ row }">
            <el-checkbox v-model="row.isSample">样例</el-checkbox>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="90">
          <template #default="{ $index }">
            <el-button size="small" type="danger" link @click="removeTestCase($index)"
              >删除</el-button
            >
          </template>
        </el-table-column>
      </el-table>

      <div class="actions">
        <el-button @click="addTestCase">添加测试数据</el-button>
        <el-button type="primary" :loading="saving" @click="save">保存题目</el-button>
      </div>
    </el-form>

    <el-dialog v-model="previewVisible" title="Markdown 预览" width="720px" top="6vh">
      <MarkdownRenderer :content="previewContent" />
    </el-dialog>
  </el-card>
</template>

<style scoped>
.actions {
  margin-top: 16px;
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}
</style>
