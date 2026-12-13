<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useRouter } from 'vue-router'

import http from '@/api/http'
import FileUpload from '@/components/FileUpload.vue'
import MarkdownRenderer from '@/components/MarkdownRenderer.vue'
import PptPlayer from '@/components/PptPlayer.vue'
import { useAuthStore } from '@/stores/auth'
import { diffTag } from '@/utils/difficulty'

interface Lesson {
  id: number
  title: string
  summary: string
  content: string
  attachmentUrl: string
  pptUrl: string
  sortOrder: number
  completedCount?: number
  problems?: { id: number; title: string; difficulty: number }[]
}

interface Course {
  id: number
  title: string
  description: string
  teacherId: number | null
  lessons: Lesson[]
}

const list = ref<Course[]>([])
const loading = ref(false)
const courseDialog = ref(false)
const savingCourse = ref(false)
const editingCourseId = ref<number | null>(null)

const courseForm = reactive({ title: '', description: '' })

const lessonDialog = ref(false)
const savingLesson = ref(false)
const currentLessons = ref<Lesson[]>([])
const currentCourseId = ref<number | null>(null)
const lessonForm = reactive({
  title: '',
  summary: '',
  content: '',
  attachmentUrl: '',
  pptUrl: '',
  problemIds: [] as number[],
})
const editingLessonId = ref<number | null>(null)
const previewVisible = ref(false)
const previewContent = ref('')
const problemOptions = ref<{ id: number; title: string }[]>([])

const auth = useAuthStore()
const isAdmin = computed(() => auth.role === 'admin')

const router = useRouter()
const lessonViewVisible = ref(false)
const lessonView = ref<Lesson | null>(null)

function openLessonView(lesson: Lesson) {
  lessonView.value = lesson
  lessonViewVisible.value = true
}

function goProblem(problemId: number) {
  router.push(`/student/problems/${problemId}`)
}

async function fetchProblemOptions() {
  try {
    const data = await http.get<{ id: number; title: string }[]>('/problems/my')
    problemOptions.value = Array.isArray(data) ? data : []
    if (problemOptions.value.length === 0) {
      ElMessage.warning('当前账号名下没有题目，请在「我的题目」中创建题目后再绑定课后练习')
    }
  } catch (e) {
    console.error('加载课后练习题目列表失败', e)
    ElMessage.error('加载课后练习题目列表失败')
  }
}

function openPreview(content: string) {
  previewContent.value = content
  previewVisible.value = true
}

async function fetchList() {
  loading.value = true
  try {
    const data = await http.get<Course[]>('/courses/my')
    list.value = data
  } finally {
    loading.value = false
  }
}

function openCreateCourse() {
  editingCourseId.value = null
  Object.assign(courseForm, { title: '', description: '' })
  courseDialog.value = true
}

async function openEditCourse(row: Course) {
  editingCourseId.value = row.id
  Object.assign(courseForm, { title: row.title, description: row.description })
  courseDialog.value = true
}

async function saveCourse() {
  if (!courseForm.title) {
    ElMessage.warning('请填写课程标题')
    return
  }
  savingCourse.value = true
  try {
    if (editingCourseId.value) {
      await http.patch(`/courses/${editingCourseId.value}`, courseForm)
    } else {
      await http.post('/courses', courseForm)
    }
    ElMessage.success('保存成功')
    courseDialog.value = false
    fetchList()
  } finally {
    savingCourse.value = false
  }
}

async function removeCourse(row: Course) {
  await ElMessageBox.confirm(`确定删除课程「${row.title}」吗？`, '提示', { type: 'warning' })
  await http.delete(`/courses/${row.id}`)
  ElMessage.success('删除成功')
  fetchList()
}

async function openLessons(row: Course) {
  currentCourseId.value = row.id
  const detail = await http.get<Course>(`/courses/${row.id}`)
  currentLessons.value = detail.lessons ?? []
  lessonDialog.value = true
  // 打开课时管理对话框时即预加载课后练习题目选项，避免下拉框为空
  fetchProblemOptions()
}

function openCreateLesson() {
  editingLessonId.value = null
  Object.assign(lessonForm, {
    title: '',
    summary: '',
    content: '',
    attachmentUrl: '',
    pptUrl: '',
    problemIds: [],
  })
  fetchProblemOptions()
}

async function openEditLesson(lesson: Lesson) {
  editingLessonId.value = lesson.id
  Object.assign(lessonForm, {
    title: lesson.title,
    summary: lesson.summary ?? '',
    content: '',
    attachmentUrl: lesson.attachmentUrl ?? '',
    pptUrl: lesson.pptUrl ?? '',
    problemIds: (lesson.problems ?? []).map((p) => p.id),
  })
  fetchProblemOptions()
}

async function saveLesson() {
  if (!lessonForm.title) {
    ElMessage.warning('请填写课时标题')
    return
  }
  savingLesson.value = true
  try {
    let lessonId = editingLessonId.value
    if (lessonId) {
      await http.patch(`/courses/lessons/${lessonId}`, lessonForm)
    } else {
      const data = await http.post<{ id: number }>(`/courses/${currentCourseId.value}/lessons`, {
        title: lessonForm.title,
        summary: lessonForm.summary,
        content: lessonForm.content,
        attachmentUrl: lessonForm.attachmentUrl,
        pptUrl: lessonForm.pptUrl,
        sortOrder: currentLessons.value.length,
      })
      lessonId = data.id
    }
    await http.post(`/courses/lessons/${lessonId}/problems`, {
      problemIds: lessonForm.problemIds,
    })
    ElMessage.success('保存成功')
    openLessons({ id: currentCourseId.value } as Course)
  } finally {
    savingLesson.value = false
  }
}

async function removeLesson(lesson: Lesson) {
  await ElMessageBox.confirm(`确定删除课时「${lesson.title}」吗？`, '提示', { type: 'warning' })
  await http.delete(`/courses/lessons/${lesson.id}`)
  ElMessage.success('删除成功')
  openLessons({ id: currentCourseId.value } as Course)
}

onMounted(fetchList)
</script>

<template>
  <el-card shadow="never">
    <div class="toolbar">
      <el-button v-if="isAdmin" type="primary" @click="openCreateCourse">新建课程</el-button>
    </div>
    <el-table :data="list" v-loading="loading">
      <el-table-column prop="id" label="编号" width="80" />
      <el-table-column prop="title" label="标题" min-width="200" />
      <el-table-column label="说明" min-width="240">
        <template #default="{ row }">
          <div v-if="row.description" class="cell-markdown">
            <MarkdownRenderer :content="row.description" :max-height="56" disable-links />
          </div>
          <span v-else class="cell-empty">-</span>
        </template>
      </el-table-column>
      <el-table-column label="课时数" width="100">
        <template #default="{ row }">{{ row.lessons?.length ?? 0 }}</template>
      </el-table-column>
      <el-table-column label="操作" width="260" fixed="right">
        <template #default="{ row }">
          <el-button size="small" type="success" plain @click="openLessons(row)">课时</el-button>
          <el-button v-if="isAdmin" size="small" @click="openEditCourse(row)">编辑</el-button>
          <el-button v-if="isAdmin" size="small" type="danger" plain @click="removeCourse(row)"
            >删除</el-button
          >
        </template>
      </el-table-column>
    </el-table>

    <el-dialog
      v-if="isAdmin"
      v-model="courseDialog"
      :title="editingCourseId ? '编辑课程' : '新建课程'"
      width="520px"
    >
      <el-form :model="courseForm" label-width="80px">
        <el-form-item label="标题">
          <el-input v-model="courseForm.title" />
        </el-form-item>
        <el-form-item>
          <template #label
            >说明
            <el-link type="primary" @click="openPreview(courseForm.description)"
              >预览</el-link
            ></template
          >
          <el-input
            v-model="courseForm.description"
            type="textarea"
            :rows="3"
            placeholder="支持 Markdown 语法"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="courseDialog = false">取消</el-button>
        <el-button type="primary" :loading="savingCourse" @click="saveCourse">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="lessonDialog" title="课时管理" width="720px">
      <div class="lesson-toolbar">
        <el-button v-if="isAdmin" size="small" type="primary" @click="openCreateLesson"
          >添加课时</el-button
        >
      </div>
      <el-table :data="currentLessons" size="small">
        <el-table-column type="index" label="#" width="60" />
        <el-table-column prop="title" label="标题" min-width="200" />
        <el-table-column label="操作" width="180">
          <template #default="{ row }">
            <el-button size="small" type="primary" link @click="openLessonView(row)"
              >查看</el-button
            >
            <el-button v-if="isAdmin" size="small" @click="openEditLesson(row)">编辑</el-button>
            <el-button v-if="isAdmin" size="small" type="danger" link @click="removeLesson(row)"
              >删除</el-button
            >
          </template>
        </el-table-column>
      </el-table>

      <template v-if="isAdmin">
        <el-divider content-position="left">课时内容</el-divider>
        <el-form :model="lessonForm" label-width="90px">
          <el-form-item label="标题">
            <el-input v-model="lessonForm.title" placeholder="课时标题" />
          </el-form-item>
          <el-form-item label="简要介绍">
            <el-input
              v-model="lessonForm.summary"
              type="textarea"
              :rows="2"
              placeholder="课时简要介绍（选填）"
            />
          </el-form-item>
          <el-form-item label="讲义文件">
            <FileUpload v-model="lessonForm.attachmentUrl" />
          </el-form-item>
          <el-form-item label="PPT 课件">
            <FileUpload v-model="lessonForm.pptUrl" />
          </el-form-item>
          <el-form-item label="课后练习">
            <el-select
              v-model="lessonForm.problemIds"
              multiple
              filterable
              placeholder="选择练习题目"
              style="width: 100%"
            >
              <el-option
                v-for="p in problemOptions"
                :key="p.id"
                :label="`${p.id}. ${p.title}`"
                :value="p.id"
              />
            </el-select>
          </el-form-item>
        </el-form>
      </template>
      <template #footer>
        <el-button @click="lessonDialog = false">关闭</el-button>
        <el-button v-if="isAdmin" type="primary" :loading="savingLesson" @click="saveLesson"
          >保存课时</el-button
        >
      </template>
    </el-dialog>

    <el-dialog
      v-model="lessonViewVisible"
      :title="lessonView?.title || '课时详情'"
      width="720px"
      top="6vh"
    >
      <div v-if="lessonView" class="lesson-view">
        <div class="lesson-head">
          <h3>{{ lessonView.title }}</h3>
          <span v-if="lessonView.completedCount" class="complete-count">
            {{ lessonView.completedCount }} 人已学完
          </span>
        </div>
        <div v-if="lessonView.summary" class="lesson-summary">
          <MarkdownRenderer :content="lessonView.summary" />
        </div>
        <div v-if="lessonView.attachmentUrl" class="lesson-attachment">
          <a :href="lessonView.attachmentUrl" target="_blank" rel="noopener">📎 下载讲义</a>
        </div>
        <div v-if="lessonView.pptUrl" class="lesson-ppt">
          <h4 class="ppt-title">课件 PPT</h4>
          <PptPlayer :src="lessonView.pptUrl" />
        </div>
        <template v-if="lessonView.problems && lessonView.problems.length">
          <el-divider content-position="left">课后练习</el-divider>
          <div class="practice-list">
            <el-tag
              v-for="p in lessonView.problems"
              :key="p.id"
              class="practice-item"
              :type="diffTag(p.difficulty).type"
              effect="plain"
              @click="goProblem(p.id)"
            >
              {{ p.id }}. {{ p.title }} · {{ diffTag(p.difficulty).label }}
            </el-tag>
          </div>
        </template>
      </div>
      <template #footer>
        <el-button @click="lessonViewVisible = false">关闭</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="previewVisible" title="Markdown 预览" width="720px" top="6vh">
      <MarkdownRenderer :content="previewContent" />
    </el-dialog>
  </el-card>
</template>

<style scoped>
.toolbar {
  margin-bottom: 16px;
}
.lesson-toolbar {
  margin-bottom: 12px;
}
.lesson-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.complete-count {
  color: #909399;
  font-size: 13px;
}
.lesson-summary {
  margin: 8px 0;
}
.lesson-attachment {
  margin: 8px 0;
}
.lesson-attachment a {
  color: #409eff;
  text-decoration: none;
}
.lesson-ppt {
  margin: 12px 0;
}
.ppt-title {
  margin: 0 0 8px;
}
.practice-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.practice-item {
  cursor: pointer;
}
.cell-markdown :deep(.markdown-body) {
  font-size: 13px;
  line-height: 1.5;
}
.cell-empty {
  color: #c0c4cc;
}
</style>
