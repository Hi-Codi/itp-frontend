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
    const data = await http.post<{ url: string; name: string }>('/upload', form)
    value.value = data.url
    ElMessage.success('文件上传成功')
  } catch {
    // 错误提示由拦截器处理
  } finally {
    uploading.value = false
    input.value = ''
  }
}

const fileName = computed(() => {
  if (!value.value) return ''
  const seg = value.value.split('/')
  return seg[seg.length - 1] || value.value
})
</script>

<template>
  <div class="file-upload">
    <div class="row">
      <el-button :loading="uploading" @click="triggerSelect">上传文件</el-button>
      <a v-if="value" class="link" :href="value" target="_blank" rel="noopener">
        查看已上传文件：{{ fileName }}
      </a>
    </div>
    <input ref="inputRef" type="file" style="display: none" @change="onFileChange" />
    <el-input v-model="value" placeholder="文件 URL（上传后自动填入，也可手动填写）" />
  </div>
</template>

<style scoped>
.file-upload {
  width: 100%;
}
.row {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 8px;
  flex-wrap: wrap;
}
.link {
  color: #409eff;
  font-size: 13px;
}
</style>
