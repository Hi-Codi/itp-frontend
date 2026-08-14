<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'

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

const route = useRoute()
const id = Number(route.params.id)
const loading = ref(false)
const course = ref<Course | null>(null)
const activeLesson = ref<number>(0)

const currentLesson = computed(() => course.value?.lessons[activeLesson.value])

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
      <p class="desc">{{ course.description }}</p>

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
            <h3>{{ currentLesson.title }}</h3>
            <MarkdownRenderer :content="currentLesson.content" />
          </div>
          <el-empty v-else description="暂无课时内容" />
        </el-col>
      </el-row>
    </el-card>
  </div>
</template>

<style scoped>
.head {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.desc {
  color: #606266;
}
.lesson-menu {
  border-right: 1px solid #e4e7ed;
}
.lesson-content {
  padding: 0 16px;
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
