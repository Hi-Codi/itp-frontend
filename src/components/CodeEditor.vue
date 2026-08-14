<script setup lang="ts">
import { cpp } from '@codemirror/lang-cpp'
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
  return lang === 'python' ? python() : cpp()
}

function createView() {
  if (!container.value) return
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
}

function syncLanguage(lang: string) {
  if (view) {
    view.dispatch({
      effects: languageCompartment.reconfigure(languageExtension(lang)),
    })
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
