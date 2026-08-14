<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'

import http from '@/api/http'
import MarkdownRenderer from '@/components/MarkdownRenderer.vue'

interface Lesson {
  id: number
  title: string
  content: string
  sortOrder: number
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
const lessonForm = reactive({ title: '', content: '' })
const editingLessonId = ref<number | null>(null)
const previewVisible = ref(false)
const previewContent = ref('')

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
}

function openCreateLesson() {
  editingLessonId.value = null
  Object.assign(lessonForm, { title: '', content: '' })
}

async function openEditLesson(lesson: Lesson) {
  editingLessonId.value = lesson.id
  Object.assign(lessonForm, { title: lesson.title, content: lesson.content })
}

async function saveLesson() {
  if (!lessonForm.title) {
    ElMessage.warning('请填写课时标题')
    return
  }
  savingLesson.value = true
  try {
    if (editingLessonId.value) {
      await http.patch(`/courses/lessons/${editingLessonId.value}`, lessonForm)
    } else {
      await http.post(`/courses/${currentCourseId.value}/lessons`, {
        ...lessonForm,
        sortOrder: currentLessons.value.length,
      })
    }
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
      <el-button type="primary" @click="openCreateCourse">新建课程</el-button>
    </div>
    <el-table :data="list" v-loading="loading">
      <el-table-column prop="id" label="编号" width="80" />
      <el-table-column prop="title" label="标题" min-width="200" />
      <el-table-column prop="description" label="说明" min-width="240" show-overflow-tooltip />
      <el-table-column label="课时数" width="100">
        <template #default="{ row }">{{ row.lessons?.length ?? 0 }}</template>
      </el-table-column>
      <el-table-column label="操作" width="260" fixed="right">
        <template #default="{ row }">
          <el-button size="small" type="success" plain @click="openLessons(row)">课时</el-button>
          <el-button size="small" @click="openEditCourse(row)">编辑</el-button>
          <el-button size="small" type="danger" plain @click="removeCourse(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog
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
          <el-input v-model="courseForm.description" type="textarea" :rows="3" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="courseDialog = false">取消</el-button>
        <el-button type="primary" :loading="savingCourse" @click="saveCourse">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="lessonDialog" title="课时管理" width="720px">
      <div class="lesson-toolbar">
        <el-button size="small" type="primary" @click="openCreateLesson">添加课时</el-button>
      </div>
      <el-table :data="currentLessons" size="small">
        <el-table-column type="index" label="#" width="60" />
        <el-table-column prop="title" label="标题" min-width="200" />
        <el-table-column label="操作" width="140">
          <template #default="{ row }">
            <el-button size="small" @click="openEditLesson(row)">编辑</el-button>
            <el-button size="small" type="danger" link @click="removeLesson(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-divider content-position="left">课时内容</el-divider>
      <el-form :model="lessonForm" label-width="70px">
        <el-form-item label="标题">
          <el-input v-model="lessonForm.title" placeholder="课时标题" />
        </el-form-item>
        <el-form-item>
          <template #label
            >内容
            <el-link type="primary" @click="openPreview(lessonForm.content)"
              >预览</el-link
            ></template
          >
          <el-input
            v-model="lessonForm.content"
            type="textarea"
            :rows="8"
            placeholder="支持 Markdown 与 LaTeX 公式"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="lessonDialog = false">关闭</el-button>
        <el-button type="primary" :loading="savingLesson" @click="saveLesson">保存课时</el-button>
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
</style>
