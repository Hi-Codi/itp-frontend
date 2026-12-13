<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import http from '@/api/http'
import MarkdownRenderer from '@/components/MarkdownRenderer.vue'
import PptPlayer from '@/components/PptPlayer.vue'
import { diffTag } from '@/utils/difficulty'

interface LessonProblem {
  id: number
  title: string
  difficulty: number
}

interface Lesson {
  id: number
  title: string
  summary: string
  content: string
  attachmentUrl: string
  pptUrl: string
  sortOrder: number
  completed?: boolean
  completedCount?: number
  problems?: LessonProblem[]
}

interface Course {
  id: number
  title: string
  description: string
  teacherId: number | null
  lessons: Lesson[]
}

const route = useRoute()
const router = useRouter()
const id = Number(route.params.id)
const loading = ref(false)
const course = ref<Course | null>(null)
const activeLesson = ref<number>(0)

const currentLesson = computed(() => course.value?.lessons[activeLesson.value])

function goProblem(problemId: number) {
  router.push(`/student/problems/${problemId}`)
}

async function toggleComplete() {
  if (!currentLesson.value) return
  const data = await http.post<{ completed: boolean }>(
    `/courses/lessons/${currentLesson.value.id}/complete`,
  )
  if (currentLesson.value) {
    currentLesson.value.completed = data.completed
    currentLesson.value.completedCount =
      (currentLesson.value.completedCount ?? 0) + (data.completed ? 1 : -1)
  }
}

onMounted(async () => {
  loading.value = true
  try {
    const data = await http.get<Course>(`/courses/${id}`)
    course.value = data
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div v-loading="loading">
    <el-card v-if="course" shadow="never">
      <div class="head">
        <h2>{{ course.title }}</h2>
      </div>
      <div v-if="course.description" class="desc">
        <MarkdownRenderer :content="course.description" />
      </div>

      <el-row :gutter="16">
        <el-col :span="7">
          <el-menu
            class="lesson-menu"
            :default-active="String(activeLesson)"
            @select="(idx: string) => (activeLesson = Number(idx))"
          >
            <el-menu-item v-for="(l, i) in course.lessons" :key="l.id" :index="String(i)">
              {{ i + 1 }}. {{ l.title }}
            </el-menu-item>
          </el-menu>
        </el-col>
        <el-col :span="17">
          <div v-if="currentLesson" class="lesson-content">
            <div class="lesson-head">
              <h3>{{ currentLesson.title }}</h3>
              <div class="lesson-actions">
                <span v-if="currentLesson.completedCount" class="complete-count">
                  {{ currentLesson.completedCount }} 人已学完
                </span>
                <el-button
                  size="small"
                  :type="currentLesson.completed ? 'success' : 'default'"
                  plain
                  @click="toggleComplete"
                >
                  {{ currentLesson.completed ? '✓ 已学完' : '标记已学完' }}
                </el-button>
              </div>
            </div>
            <div v-if="currentLesson.summary" class="summary">
              <MarkdownRenderer :content="currentLesson.summary" />
            </div>
            <div v-if="currentLesson.attachmentUrl" class="attachment">
              <a :href="currentLesson.attachmentUrl" target="_blank" rel="noopener">
                📎 下载讲义
              </a>
            </div>
            <div v-if="currentLesson.pptUrl" class="ppt">
              <el-divider content-position="left">课件 PPT</el-divider>
              <PptPlayer :src="currentLesson.pptUrl" />
            </div>
            <template v-if="currentLesson.problems && currentLesson.problems.length">
              <h4 class="practice-title">课后练习</h4>
              <div class="practice-list">
                <el-tag
                  v-for="p in currentLesson.problems"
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
          <el-empty v-else description="暂无课时内容" />
        </el-col>
      </el-row>
    </el-card>
  </div>
</template>

<style scoped>
.lesson-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.lesson-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}
.complete-count {
  color: #909399;
  font-size: 13px;
}
.head {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.desc {
  color: #606266;
  margin-bottom: 12px;
}
.desc :deep(.markdown-body) {
  color: #606266;
}
.lesson-menu {
  border-right: 1px solid #e4e7ed;
}
.lesson-content {
  padding: 0 16px;
}
.summary {
  color: #606266;
  background: #f5f7fa;
  border-radius: 6px;
  padding: 8px 12px;
  margin-bottom: 8px;
}
.attachment {
  margin: 8px 0;
}
.attachment a {
  color: #409eff;
  text-decoration: none;
  font-weight: 600;
}
.attachment a:hover {
  text-decoration: underline;
}
.practice-title {
  margin: 16px 0 8px;
}
.practice-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.practice-item {
  cursor: pointer;
}
.content {
  color: #303133;
  line-height: 1.8;
  white-space: pre-wrap;
  font-size: 14px;
}
.content :deep(code) {
  background: #f5f7fa;
  padding: 2px 6px;
  border-radius: 3px;
}
</style>
