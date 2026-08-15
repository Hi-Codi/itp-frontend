<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { Moon, Sunny } from '@element-plus/icons-vue'

const KEY = 'hicodi_theme'
const isDark = ref(false)

function apply(dark: boolean) {
  isDark.value = dark
  document.documentElement.classList.toggle('dark', dark)
  localStorage.setItem(KEY, dark ? 'dark' : 'light')
}

function toggle() {
  apply(!isDark.value)
}

onMounted(() => {
  apply(localStorage.getItem(KEY) === 'dark')
})
</script>

<template>
  <el-icon
    :size="18"
    class="theme-toggle"
    :title="isDark ? '切换到浅色' : '切换到深色'"
    @click="toggle"
  >
    <Sunny v-if="isDark" />
    <Moon v-else />
  </el-icon>
</template>

<style scoped>
.theme-toggle {
  cursor: pointer;
  color: #606266;
}
.theme-toggle:hover {
  color: #409eff;
}
</style>
