<script setup lang="ts">
import { cpp } from '@codemirror/lang-cpp'
import { go } from '@codemirror/lang-go'
import { java } from '@codemirror/lang-java'
import { python } from '@codemirror/lang-python'
import { Compartment, EditorState } from '@codemirror/state'
import { oneDark } from '@codemirror/theme-one-dark'
import { EditorView, basicSetup } from 'codemirror'
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = defineProps<{
  modelValue: string
  language?: string
  readonly?: boolean
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
}>()

const container = ref<HTMLElement>()
let view: EditorView | null = null
const languageCompartment = new Compartment()

function languageExtension(lang: string) {
  if (lang === 'python') return python()
  if (lang === 'java') return java()
  if (lang === 'go') return go()
  return cpp()
}

function createView() {
  if (!container.value) return
  try {
    view = new EditorView({
      state: EditorState.create({
        doc: props.modelValue,
        extensions: [
          basicSetup,
          oneDark,
          languageCompartment.of(languageExtension(props.language ?? 'cpp')),
          EditorView.editable.of(!props.readonly),
          EditorView.updateListener.of((update) => {
            if (update.docChanged) {
              emit('update:modelValue', update.state.doc.toString())
            }
          }),
        ],
      }),
      parent: container.value,
    })
  } catch (e) {
    console.error('[CodeEditor] 编辑器初始化失败，回退基础模式:', e)
    try {
      view = new EditorView({
        state: EditorState.create({
          doc: props.modelValue,
          extensions: [basicSetup, oneDark, EditorView.editable.of(!props.readonly)],
        }),
        parent: container.value,
      })
    } catch {
      /* 忽略 */
    }
  }
}

function syncLanguage(lang: string) {
  if (view) {
    try {
      view.dispatch({
        effects: languageCompartment.reconfigure(languageExtension(lang)),
      })
    } catch {
      // 语言扩展切换失败时保持编辑器可用
    }
  }
}

onMounted(() => {
  createView()
})

watch(
  () => props.language,
  (lang) => {
    if (lang) syncLanguage(lang)
  },
)

watch(
  () => props.modelValue,
  (val) => {
    if (view && view.state.doc.toString() !== val) {
      view.dispatch({
        changes: { from: 0, to: view.state.doc.length, insert: val },
      })
    }
  },
)

onBeforeUnmount(() => {
  view?.destroy()
})
</script>

<template>
  <div ref="container" class="code-editor"></div>
</template>

<style scoped>
.code-editor {
  height: 100%;
  min-height: 300px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  overflow: hidden;
  text-align: left;
}
.code-editor :deep(.cm-editor) {
  height: 100%;
  font-size: 14px;
}
.code-editor :deep(.cm-scroller) {
  overflow: auto;
}
</style>
