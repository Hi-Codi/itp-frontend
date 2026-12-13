<script setup lang="ts"></script>

<template>
  <router-view />
</template>

<style>
html.dark {
  color-scheme: dark;
}
html.dark body {
  background: #0d1117;
}
html.dark .el-main {
  background: #0d1117 !important;
}
html.dark .el-aside {
  background: #161b22 !important;
}
html.dark .el-header {
  background: #161b22 !important;
  border-color: #30363d !important;
}
</style>
