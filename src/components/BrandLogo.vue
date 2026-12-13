<script setup lang="ts">
import { onMounted, ref } from 'vue'

import { getSiteName, loadSiteSettings } from '@/utils/site'

const props = withDefaults(
  defineProps<{
    /** 图片高度或文本字号 */
    size?: string
    /** 浅色背景（登录页等），文本用深色 */
    light?: boolean
  }>(),
  { size: '32px', light: false },
)

const siteName = ref(getSiteName())
const siteLogo = ref('')

onMounted(async () => {
  const s = await loadSiteSettings()
  siteName.value = s.name
  siteLogo.value = s.logo
})
</script>

<template>
  <div class="brand">
    <img
      v-if="siteLogo"
      :src="siteLogo"
      class="brand-img"
      :style="{ height: props.size }"
      alt="logo"
    />
    <span
      v-else
      class="brand-text"
      :class="{ light: props.light }"
      :style="{ fontSize: props.size }"
    >
      {{ siteName }}
    </span>
  </div>
</template>

<style scoped>
.brand {
  display: inline-flex;
  align-items: center;
}
.brand-img {
  max-width: 180px;
  object-fit: contain;
}
.brand-text {
  font-weight: 700;
  color: #fff;
  white-space: nowrap;
  line-height: 1;
}
.brand-text.light {
  color: #303133;
}
</style>
