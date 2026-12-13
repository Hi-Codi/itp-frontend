<script setup lang="ts">
import hljs from 'highlight.js/lib/common'
import katex from 'katex'
import MarkdownIt from 'markdown-it'
import texmath from 'markdown-it-texmath'
import { computed } from 'vue'

import 'highlight.js/styles/github-dark.css'
import 'katex/dist/katex.min.css'

// 全局复用同一个 markdown-it 实例
const md = new MarkdownIt({
  html: false,
  linkify: true,
  breaks: true,
})
md.use(texmath, {
  engine: katex,
  delimiters: 'dollars',
  katexOptions: { throwOnError: false },
})

// 代码块语法高亮（highlight.js）
md.renderer.rules.fence = (tokens, idx) => {
  const token = tokens[idx]
  if (!token) return ''
  const info = (token.info || '').trim()
  const lang = info.split(/\s+/g)[0]
  const code = token.content

  if (lang && hljs.getLanguage(lang)) {
    try {
      const highlighted = hljs.highlight(code, { language: lang, ignoreIllegals: true }).value
      return `<pre class="hljs"><code class="language-${lang}">${highlighted}</code></pre>`
    } catch {
      // 高亮失败时回退为纯文本
    }
  }
  return `<pre class="hljs"><code>${md.utils.escapeHtml(code)}</code></pre>`
}

const props = withDefaults(
  defineProps<{
    content: string
    /** 限高像素值，传入后超出部分裁剪（用于列表卡片、表格单元格等紧凑场景） */
    maxHeight?: number
    /** 禁用内容中的链接点击（避免破坏外层可点击卡片的跳转） */
    disableLinks?: boolean
  }>(),
  { maxHeight: undefined, disableLinks: false },
)

const html = computed(() => md.render(props.content ?? ''))
const clampStyle = computed(() =>
  props.maxHeight ? { maxHeight: `${props.maxHeight}px`, overflow: 'hidden' } : undefined,
)
</script>

<template>
  <div
    class="markdown-body"
    :class="{ 'is-link-disabled': disableLinks, 'is-clamped': Boolean(maxHeight) }"
    :style="clampStyle"
    v-html="html"
  ></div>
</template>

<style scoped>
.markdown-body {
  line-height: 1.7;
  color: #303133;
  font-size: 14px;
  word-wrap: break-word;
}
.markdown-body :deep(h1),
.markdown-body :deep(h2),
.markdown-body :deep(h3),
.markdown-body :deep(h4) {
  margin: 1.2em 0 0.6em;
  font-weight: 600;
  line-height: 1.4;
}
.markdown-body :deep(h1) {
  font-size: 1.6em;
}
.markdown-body :deep(h2) {
  font-size: 1.4em;
}
.markdown-body :deep(h3) {
  font-size: 1.2em;
}
.markdown-body :deep(p) {
  margin: 0.6em 0;
}
.markdown-body :deep(ul),
.markdown-body :deep(ol) {
  padding-left: 1.6em;
  margin: 0.6em 0;
}
.markdown-body :deep(li) {
  margin: 0.25em 0;
}
.markdown-body :deep(a) {
  color: #409eff;
  text-decoration: none;
}
.markdown-body :deep(a:hover) {
  text-decoration: underline;
}
.markdown-body.is-link-disabled :deep(a) {
  pointer-events: none;
}
.markdown-body.is-clamped :deep(h1),
.markdown-body.is-clamped :deep(h2),
.markdown-body.is-clamped :deep(h3),
.markdown-body.is-clamped :deep(h4) {
  font-size: 1.1em;
  margin: 0.4em 0 0.3em;
}
.markdown-body.is-clamped :deep(p),
.markdown-body.is-clamped :deep(ul),
.markdown-body.is-clamped :deep(ol) {
  margin: 0.25em 0;
}
.markdown-body :deep(code) {
  background: #f5f7fa;
  padding: 2px 6px;
  border-radius: 4px;
  font-family: Consolas, Monaco, 'Courier New', monospace;
  font-size: 0.9em;
}
.markdown-body :deep(pre) {
  background: #282c34;
  color: #abb2bf;
  padding: 12px 16px;
  border-radius: 6px;
  overflow-x: auto;
  margin: 0.8em 0;
  line-height: 1.5;
}
.markdown-body :deep(pre code) {
  background: none;
  padding: 0;
  color: inherit;
  font-size: 0.9em;
}
.markdown-body :deep(blockquote) {
  border-left: 4px solid #dcdfe6;
  padding-left: 12px;
  color: #909399;
  margin: 0.8em 0;
}
.markdown-body :deep(table) {
  border-collapse: collapse;
  margin: 0.8em 0;
  width: 100%;
}
.markdown-body :deep(th),
.markdown-body :deep(td) {
  border: 1px solid #dcdfe6;
  padding: 6px 12px;
}
.markdown-body :deep(th) {
  background: #f5f7fa;
}
.markdown-body :deep(img) {
  max-width: 100%;
}
.markdown-body :deep(.katex-display) {
  margin: 0.8em 0;
  overflow-x: auto;
  overflow-y: hidden;
}
</style>
