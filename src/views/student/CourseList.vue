<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

import http from '@/api/http'
import MarkdownRenderer from '@/components/MarkdownRenderer.vue'

interface Course {
  id: number
  title: string
  description: string
  teacherId: number | null
}

const router = useRouter()
const list = ref<Course[]>([])
const loading = ref(false)

onMounted(async () => {
  loading.value = true
  try {
    const data = await http.get<Course[]>('/courses')
    list.value = data
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div v-loading="loading">
    <el-empty v-if="!loading && list.length === 0" description="暂无课程" />
    <div class="grid">
      <el-card
        v-for="item in list"
        :key="item.id"
        shadow="hover"
        class="course-card"
        @click="router.push(`/student/courses/${item.id}`)"
      >
        <h3>{{ item.title }}</h3>
        <div v-if="item.description" class="desc">
          <MarkdownRenderer :content="item.description" :max-height="96" disable-links />
        </div>
        <div v-else class="desc desc-empty">暂无简介</div>
        <p class="foot">进入课程 →</p>
      </el-card>
    </div>
  </div>
</template>

<style scoped>
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 16px;
}
.course-card {
  cursor: pointer;
}
.course-card h3 {
  margin: 0 0 8px;
}
.desc {
  color: #606266;
  min-height: 40px;
  margin-bottom: 8px;
}
.desc :deep(.markdown-body) {
  color: #606266;
}
.desc-empty {
  font-size: 13px;
  color: #c0c4cc;
}
.foot {
  color: #409eff;
  font-size: 13px;
}
</style>
