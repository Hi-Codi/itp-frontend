<script setup lang="ts"></script>

<template>
  <div class="auth-layout">
    <div class="auth-card">
      <h1 class="brand">HiCodi ITP</h1>
      <p class="slogan">信息学竞赛教学与练习平台</p>
      <router-view />
    </div>
  </div>
</template>

<style scoped>
.auth-layout {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}
.auth-card {
  width: 420px;
  background: #fff;
  border-radius: 12px;
  padding: 40px 36px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
}
.brand {
  text-align: center;
  color: #409eff;
  margin: 0 0 4px;
  font-size: 28px;
}
.slogan {
  text-align: center;
  color: #909399;
  margin: 0 0 24px;
  font-size: 14px;
}
</style>
