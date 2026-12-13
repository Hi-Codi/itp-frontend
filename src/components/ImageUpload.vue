<script setup lang="ts">
import { computed, ref } from 'vue'
import { ElMessage } from 'element-plus'

import http from '@/api/http'

const props = defineProps<{ modelValue: string }>()

const emit = defineEmits<{ (e: 'update:modelValue', value: string): void }>()

const uploading = ref(false)
const inputRef = ref<HTMLInputElement>()

const value = computed({
  get: () => props.modelValue,
  set: (v: string) => emit('update:modelValue', v),
})

function triggerSelect() {
  inputRef.value?.click()
}

async function onFileChange(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  const form = new FormData()
  form.append('file', file)
  uploading.value = true
  try {
    const data = await http.post<{ url: string }>('/upload', form)
    value.value = data.url
    ElMessage.success('图片上传成功')
  } catch {
    // 错误提示由拦截器处理
  } finally {
    uploading.value = false
    input.value = ''
  }
}
</script>

<template>
  <div class="image-upload">
    <div class="row">
      <el-button :loading="uploading" @click="triggerSelect">上传图片</el-button>
      <span class="tip">支持 PNG / JPG / GIF / WebP / SVG，≤ 5MB</span>
    </div>
    <input
      ref="inputRef"
      type="file"
      accept="image/*"
      style="display: none"
      @change="onFileChange"
    />
    <el-input v-model="value" placeholder="图片 URL（上传后自动填入，也可手动填写）" />
    <div v-if="value" class="preview">
      <img :src="value" alt="预览" />
    </div>
  </div>
</template>

<style scoped>
.image-upload {
  width: 100%;
}
.row {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 8px;
}
.tip {
  color: #909399;
  font-size: 13px;
}
.preview {
  margin-top: 8px;
  max-width: 220px;
  border: 1px solid #dcdfe6;
  border-radius: 6px;
  padding: 6px;
  background: #f5f7fa;
}
.preview img {
  max-width: 100%;
  max-height: 120px;
  display: block;
}
</style>
