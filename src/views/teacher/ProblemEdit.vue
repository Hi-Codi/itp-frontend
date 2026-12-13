<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useRoute, useRouter } from 'vue-router'

import http from '@/api/http'
import MarkdownRenderer from '@/components/MarkdownRenderer.vue'
import { DIFF_LEVELS, diffLabel } from '@/utils/difficulty'
import {
  mergeTestCases,
  splitTestCases,
  type EditableTestCase,
  type TestCaseLike,
} from '@/utils/problemSamples'

const route = useRoute()
const router = useRouter()
const id = route.params.id ? Number(route.params.id) : null

const loading = ref(false)
const saving = ref(false)
const tagOptions = ref<string[]>([])
const previewVisible = ref(false)
const previewContent = ref('')

const form = reactive({
  title: '',
  description: '',
  inputDesc: '',
  outputDesc: '',
  hint: '',
  difficulty: 1,
  tags: [] as string[],
  timeLimit: 1000,
  memoryLimit: 256,
  isPublic: false,
  lgPid: '',
})

const sampleCases = ref<EditableTestCase[]>([])
const hiddenCases = ref<EditableTestCase[]>([])
const savedId = ref<number | null>(id)

function openPreview(content: string) {
  previewContent.value = content
  previewVisible.value = true
}

async function reloadTestCases(problemId: number) {
  const data = await http.get<{
    testCases: TestCaseLike[]
    sampleInput: string
    sampleOutput: string
  }>(`/problems/${problemId}/manage`)
  const split = splitTestCases(data.testCases ?? [], data.sampleInput, data.sampleOutput)
  sampleCases.value = split.samples
  hiddenCases.value = split.hidden
}

onMounted(async () => {
  http
    .get<{ id: number; name: string }[]>('/tags')
    .then((data) => {
      tagOptions.value = (Array.isArray(data) ? data : []).map((tag) => tag.name)
    })
    .catch(() => {
      tagOptions.value = []
    })

  if (!id) return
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
      testCases: TestCaseLike[]
    }>(`/problems/${id}/manage`)
    Object.assign(form, {
      title: data.title,
      description: data.description,
      inputDesc: data.inputDesc,
      outputDesc: data.outputDesc,
      hint: data.hint,
      difficulty: data.difficulty,
      tags: data.tags ?? [],
      timeLimit: data.timeLimit,
      memoryLimit: data.memoryLimit,
      isPublic: data.isPublic,
      lgPid: data.lgPid ?? '',
    })
    const split = splitTestCases(data.testCases ?? [], data.sampleInput, data.sampleOutput)
    sampleCases.value = split.samples
    hiddenCases.value = split.hidden
  } finally {
    loading.value = false
  }
})

async function save() {
  if (!form.title.trim()) {
    ElMessage.warning('请填写题目名称')
    return
  }
  const emptySampleIndex = sampleCases.value.findIndex(
    (item) => !item.input.trim() && !item.expectedOutput.trim(),
  )
  if (emptySampleIndex >= 0) {
    ElMessage.warning(`样例 #${emptySampleIndex + 1} 的输入和输出不能同时为空`)
    return
  }
  if (!sampleCases.value.length) {
    ElMessage.warning('建议至少添加一组样例数据')
  }
  // 忽略刚添加但完全没有内容的隐藏测试点
  const hiddenForSave = hiddenCases.value.filter(
    (item) => item.id !== undefined || item.input || item.expectedOutput,
  )
  const total = sampleCases.value.length + hiddenForSave.length
  if (total > 1000) {
    ElMessage.warning('测试点总数不能超过 1000')
    return
  }

  saving.value = true
  try {
    const payload = {
      ...form,
      testCases: mergeTestCases(sampleCases.value, hiddenForSave),
    }
    if (savedId.value) {
      await http.patch(`/problems/${savedId.value}`, payload)
      await reloadTestCases(savedId.value)
    } else {
      const data = await http.post<{ id: number }>('/problems', payload)
      savedId.value = data.id
      router.replace(`/teacher/problem/edit/${data.id}`)
      await reloadTestCases(data.id)
    }
    ElMessage.success('保存成功')
  } finally {
    saving.value = false
  }
}

function addSample() {
  sampleCases.value.push({ input: '', expectedOutput: '' })
}

function removeSample(index: number) {
  sampleCases.value.splice(index, 1)
}

function moveSample(index: number, delta: number) {
  const target = index + delta
  if (target < 0 || target >= sampleCases.value.length) return
  const [item] = sampleCases.value.splice(index, 1)
  if (item) sampleCases.value.splice(target, 0, item)
}

function addHidden() {
  hiddenCases.value.push({ input: '', expectedOutput: '' })
}

function removeHidden(index: number) {
  hiddenCases.value.splice(index, 1)
}

function moveHidden(index: number, delta: number) {
  const target = index + delta
  if (target < 0 || target >= hiddenCases.value.length) return
  const [item] = hiddenCases.value.splice(index, 1)
  if (item) hiddenCases.value.splice(target, 0, item)
}

// ---- ZIP 导入 ----
interface ZipPairPreview {
  no: number
  inputBytes: number
  outputBytes: number
  inputPreview: string
  outputPreview: string
}

interface ZipPreviewData {
  dryRun: boolean
  mode: string
  total: number
  sampleCount: number
  hiddenCount: number
  pairs: ZipPairPreview[]
  warnings: string[]
  errors: string[]
}

type ZipMode = 'replace-hidden' | 'append-hidden' | 'replace-all'

const zipDialogVisible = ref(false)
const zipFile = ref<File | null>(null)
const zipMode = ref<ZipMode>('replace-hidden')
const zipSampleCount = ref(0)
const zipPreview = ref<ZipPreviewData | null>(null)
const zipPreviewLoading = ref(false)
const zipImporting = ref(false)

function openZipDialog() {
  if (!savedId.value) {
    ElMessage.warning('请先保存题目后再导入 ZIP')
    return
  }
  zipFile.value = null
  zipPreview.value = null
  zipMode.value = 'replace-hidden'
  zipSampleCount.value = 0
  zipDialogVisible.value = true
}

function onZipFileChange(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0] ?? null
  if (file && !file.name.toLowerCase().endsWith('.zip')) {
    ElMessage.warning('请选择 .zip 文件')
    input.value = ''
    zipFile.value = null
    return
  }
  zipFile.value = file
  zipPreview.value = null
}

function buildZipForm(dryRun: boolean) {
  const data = new FormData()
  if (zipFile.value) data.append('file', zipFile.value)
  data.append('mode', zipMode.value)
  data.append('sampleCount', String(zipSampleCount.value))
  data.append('dryRun', dryRun ? '1' : '0')
  return data
}

async function previewZip() {
  if (!savedId.value) return
  if (!zipFile.value) {
    ElMessage.warning('请选择 ZIP 文件')
    return
  }
  zipPreviewLoading.value = true
  try {
    const data = await http.post<ZipPreviewData>(
      `/problems/${savedId.value}/test-cases/import`,
      buildZipForm(true),
    )
    zipPreview.value = data
    if (data.errors.length) {
      ElMessage.error('ZIP 解析有错误，请查看下方列表')
    } else {
      ElMessage.success(`解析到 ${data.total} 组测试点`)
    }
  } finally {
    zipPreviewLoading.value = false
  }
}

async function applyZip() {
  if (!savedId.value || !zipPreview.value) return
  if (zipPreview.value.errors.length) {
    ElMessage.warning('请先修复 ZIP 解析错误')
    return
  }
  if (zipMode.value === 'replace-all') {
    try {
      await ElMessageBox.confirm(
        '替换全部测试数据会删除现有样例和隐藏测试点，是否继续？',
        '确认导入',
        { type: 'warning' },
      )
    } catch {
      return
    }
  }
  zipImporting.value = true
  try {
    const data = await http.post<{ imported: number }>(
      `/problems/${savedId.value}/test-cases/import`,
      buildZipForm(false),
    )
    ElMessage.success(`已导入 ${data.imported} 组测试点`)
    zipDialogVisible.value = false
    await reloadTestCases(savedId.value)
  } finally {
    zipImporting.value = false
  }
}

// ---- AI 推荐标签 ----
const aiTagLoading = ref(false)

async function aiSuggestTags() {
  if (!savedId.value) {
    ElMessage.warning('请先保存题目后再使用 AI 推荐标签')
    return
  }
  aiTagLoading.value = true
  try {
    const data = await http.post<{ content: string }>('/ai/tag-suggest', {
      problemId: savedId.value,
    })
    const parsed = JSON.parse(data.content) as { tags?: string[] }
    const valid = parsed.tags ?? []
    if (!valid.length) return ElMessage.info('AI 未推荐出合适的标签')
    form.tags = [...new Set([...form.tags, ...valid])]
    ElMessage.success(`已添加 ${valid.length} 个推荐标签`)
  } catch (error: any) {
    ElMessage.error(error?.message || 'AI 服务暂不可用')
  } finally {
    aiTagLoading.value = false
  }
}
</script>

<template>
  <el-card shadow="never" v-loading="loading">
    <template #header>{{ savedId ? '编辑题目' : '新建题目' }}</template>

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
                v-for="level in DIFF_LEVELS"
                :key="level"
                :label="`${level}（${diffLabel(level)}）`"
                :value="level"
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
            <el-option v-for="tag in tagOptions" :key="tag" :label="tag" :value="tag" />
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

      <el-divider content-position="left">样例数据</el-divider>
      <div class="section-tip">学生题目页会按顺序展示全部样例，至少建议保留一组。</div>

      <div v-for="(sample, index) in sampleCases" :key="sample.id ?? `sample-${index}`" class="sample-card">
        <div class="sample-head">
          <span class="sample-title">样例 #{{ index + 1 }}</span>
          <div class="sample-actions">
            <el-button size="small" text :disabled="index === 0" @click="moveSample(index, -1)"
              >上移</el-button
            >
            <el-button
              size="small"
              text
              :disabled="index === sampleCases.length - 1"
              @click="moveSample(index, 1)"
              >下移</el-button
            >
            <el-button size="small" text type="danger" @click="removeSample(index)">删除</el-button>
          </div>
        </div>
        <el-form-item label="输入">
          <el-input v-model="sample.input" type="textarea" :rows="2" placeholder="样例输入" />
        </el-form-item>
        <el-form-item label="输出">
          <el-input
            v-model="sample.expectedOutput"
            type="textarea"
            :rows="2"
            placeholder="样例输出"
          />
        </el-form-item>
      </div>

      <el-button @click="addSample">添加样例</el-button>

      <el-divider content-position="left">评测数据（隐藏测试点）</el-divider>
      <div class="hidden-toolbar">
        <span class="section-tip">共 {{ hiddenCases.length }} 组隐藏测试点，ZIP 导入默认只替换这里。</span>
        <div class="sample-actions">
          <el-button @click="addHidden">添加隐藏测试点</el-button>
          <el-button type="primary" plain @click="openZipDialog">从 ZIP 导入</el-button>
        </div>
      </div>

      <el-table :data="hiddenCases" size="small">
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
        <el-table-column label="操作" width="150">
          <template #default="{ $index }">
            <el-button size="small" text :disabled="$index === 0" @click="moveHidden($index, -1)"
              >上移</el-button
            >
            <el-button size="small" text type="danger" @click="removeHidden($index)"
              >删除</el-button
            >
          </template>
        </el-table-column>
      </el-table>

      <div class="actions">
        <el-button type="primary" :loading="saving" @click="save">保存题目</el-button>
      </div>
    </el-form>

    <el-dialog v-model="previewVisible" title="Markdown 预览" width="720px" top="6vh">
      <MarkdownRenderer :content="previewContent" />
    </el-dialog>

    <el-dialog v-model="zipDialogVisible" title="从 ZIP 导入测试数据" width="720px" top="6vh">
      <el-alert
        type="info"
        :closable="false"
        show-icon
        title="ZIP 内文件按 1.in / 1.out、2.in / 2.out 配对；默认只替换隐藏测试数据，样例保持不变。"
        style="margin-bottom: 12px"
      />

      <el-form label-width="110px">
        <el-form-item label="ZIP 文件">
          <input type="file" accept=".zip" @change="onZipFileChange" />
          <span v-if="zipFile" class="file-name">{{ zipFile.name }}</span>
        </el-form-item>
        <el-form-item label="导入方式">
          <el-radio-group v-model="zipMode" @change="zipPreview = null">
            <el-radio value="replace-hidden">替换隐藏测试数据</el-radio>
            <el-radio value="append-hidden">追加隐藏测试数据</el-radio>
            <el-radio value="replace-all">替换全部测试数据</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item v-if="zipMode === 'replace-all'" label="前 N 组样例">
          <el-input-number v-model="zipSampleCount" :min="0" :max="zipPreview?.total ?? 1000" />
        </el-form-item>
      </el-form>

      <div class="zip-actions">
        <el-button :loading="zipPreviewLoading" :disabled="!zipFile" @click="previewZip"
          >预览</el-button
        >
      </div>

      <template v-if="zipPreview">
        <el-alert
          v-if="zipPreview.errors.length"
          type="error"
          :closable="false"
          title="ZIP 解析存在错误，请修复后重试"
          style="margin: 12px 0"
        >
          <div v-for="(error, index) in zipPreview.errors" :key="index">{{ error }}</div>
        </el-alert>
        <el-alert
          v-else
          type="success"
          :closable="false"
          :title="`成功解析 ${zipPreview.total} 组测试点：样例 ${zipPreview.sampleCount} 组，隐藏 ${zipPreview.hiddenCount} 组`"
          style="margin: 12px 0"
        />
        <el-alert
          v-if="zipPreview.warnings.length"
          type="warning"
          :closable="false"
          title="提示"
          style="margin-bottom: 12px"
        >
          <div v-for="(warning, index) in zipPreview.warnings" :key="index">{{ warning }}</div>
        </el-alert>

        <el-table :data="zipPreview.pairs" size="small" max-height="300">
          <el-table-column prop="no" label="编号" width="80" />
          <el-table-column prop="inputPreview" label="输入预览" min-width="180" />
          <el-table-column prop="outputPreview" label="输出预览" min-width="180" />
          <el-table-column label="大小" width="140">
            <template #default="{ row }">
              {{ row.inputBytes }} / {{ row.outputBytes }} B
            </template>
          </el-table-column>
        </el-table>
      </template>

      <template #footer>
        <el-button @click="zipDialogVisible = false">取消</el-button>
        <el-button
          type="primary"
          :loading="zipImporting"
          :disabled="!zipPreview || zipPreview.errors.length > 0"
          @click="applyZip"
        >
          确认导入
        </el-button>
      </template>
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
.section-tip {
  color: #909399;
  font-size: 12px;
  margin-bottom: 8px;
}
.sample-card {
  border: 1px solid #e4e7ed;
  border-radius: 6px;
  padding: 12px 12px 0;
  margin-bottom: 12px;
  background: #fafafa;
}
.sample-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}
.sample-title {
  font-weight: 600;
  color: #303133;
}
.sample-actions {
  display: flex;
  align-items: center;
  gap: 4px;
}
.hidden-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 8px;
}
.zip-actions {
  display: flex;
  justify-content: flex-start;
  margin-bottom: 8px;
}
.file-name {
  margin-left: 8px;
  color: #606266;
  font-size: 12px;
}
</style>
