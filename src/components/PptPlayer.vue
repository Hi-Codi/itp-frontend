<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { init } from 'pptx-preview'

const props = defineProps<{ src: string }>()

const rootRef = ref<HTMLDivElement>()
const containerRef = ref<HTMLDivElement>()
const loading = ref(false)
const error = ref('')
const currentIndex = ref(0)
const slideCount = ref(0)
const isFullscreen = ref(false)

let previewer: ReturnType<typeof init> | null = null

async function loadPpt() {
  if (!props.src || !containerRef.value) return
  loading.value = true
  error.value = ''
  currentIndex.value = 0
  slideCount.value = 0
  try {
    previewer?.destroy()
    previewer = null
    containerRef.value.innerHTML = ''
    const resp = await fetch(props.src)
    if (!resp.ok) throw new Error(`加载失败：${resp.status}`)
    const buffer = await resp.arrayBuffer()
    previewer = init(containerRef.value, { width: 960, height: 540, mode: 'slide' })
    await previewer.preview(buffer)
    slideCount.value = previewer.slideCount ?? 0
    currentIndex.value = previewer.currentIndex ?? 0
    nextTick(applyScale)
  } catch (e) {
    error.value = 'PPT 解析失败，请确认文件为 PPTX 格式'
    console.error('[PptPlayer]', e)
  } finally {
    loading.value = false
  }
}

function prev() {
  if (!previewer) return
  previewer.renderPreSlide()
  currentIndex.value = previewer.currentIndex ?? 0
}

function next() {
  if (!previewer) return
  previewer.renderNextSlide()
  currentIndex.value = previewer.currentIndex ?? 0
}

async function toggleFullscreen() {
  if (!rootRef.value) return
  try {
    if (!document.fullscreenElement) {
      await rootRef.value.requestFullscreen()
    } else {
      await document.exitFullscreen()
    }
  } catch (e) {
    console.error('[PptPlayer] fullscreen', e)
  }
}

function onFullscreenChange() {
  isFullscreen.value = !!document.fullscreenElement
  nextTick(applyScale)
}

// 全屏时按容器尺寸等比缩放幻灯片铺满
function applyScale() {
  const container = containerRef.value
  if (!container) return
  const wrapper = container.querySelector('.pptx-preview-wrapper') as HTMLElement | null
  if (!wrapper) return
  if (isFullscreen.value) {
    const baseW = 960
    const baseH = 540
    const scale = Math.min(container.clientWidth / baseW, container.clientHeight / baseH)
    wrapper.style.transform = `scale(${scale})`
    wrapper.style.transformOrigin = 'center center'
  } else {
    wrapper.style.transform = ''
    wrapper.style.transformOrigin = ''
  }
}

watch(() => props.src, loadPpt)
onMounted(() => {
  loadPpt()
  document.addEventListener('fullscreenchange', onFullscreenChange)
})
onBeforeUnmount(() => {
  previewer?.destroy()
  previewer = null
  document.removeEventListener('fullscreenchange', onFullscreenChange)
})
</script>

<template>
  <div ref="rootRef" class="ppt-player">
    <div class="ppt-toolbar">
      <el-button-group>
        <el-button size="small" :disabled="loading || !slideCount" @click="prev"
          >◀ 上一页</el-button
        >
        <el-button size="small" :disabled="loading || !slideCount" @click="next"
          >下一页 ▶</el-button
        >
      </el-button-group>
      <span class="ppt-page">{{ slideCount ? currentIndex + 1 : 0 }} / {{ slideCount }}</span>
      <el-button
        size="small"
        type="primary"
        plain
        :disabled="!src || loading"
        @click="toggleFullscreen"
      >
        {{ isFullscreen ? '退出全屏' : '全屏播放' }}
      </el-button>
    </div>
    <div ref="containerRef" class="ppt-container" v-loading="loading" />
    <div v-if="error" class="ppt-error">{{ error }}</div>
  </div>
</template>

<style scoped>
.ppt-player {
  width: 100%;
}
.ppt-toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 8px;
}
.ppt-page {
  color: #606266;
  font-size: 13px;
}
.ppt-container {
  width: 100%;
  min-height: 400px;
  background: #f5f7fa;
  border: 1px solid #e4e7ed;
  border-radius: 6px;
  overflow: hidden;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
}
.ppt-container :deep(.pptx-preview-wrapper-next),
.ppt-container :deep(.pptx-preview-wrapper-pagination) {
  display: none;
}
.ppt-player:fullscreen {
  background: #000;
  padding: 16px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  width: 100vw;
  height: 100vh;
}
.ppt-player:fullscreen .ppt-container {
  flex: 1;
  border: none;
  background: #000;
}
.ppt-player:fullscreen .ppt-page {
  color: #ccc;
}
.ppt-error {
  color: #f56c6c;
  padding: 16px;
  text-align: center;
}
</style>
