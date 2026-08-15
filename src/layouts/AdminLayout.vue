<script setup lang="ts">
import { useRouter } from 'vue-router'

import BrandLogo from '@/components/BrandLogo.vue'
import NotificationBell from '@/components/NotificationBell.vue'
import PortalSwitcher from '@/components/PortalSwitcher.vue'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()

function handleCommand(cmd: string) {
  if (cmd === 'logout') {
    auth.logout()
    router.push('/login')
  } else if (cmd === 'profile') {
    router.push('/admin/profile')
  }
}
</script>

<template>
  <el-container class="layout">
    <el-aside width="220px" class="aside">
      <div class="logo"><BrandLogo size="18px" /><span class="logo-sub">· 管理</span></div>
      <el-menu :default-active="$route.path" router class="menu">
        <el-menu-item index="/admin/overview">
          <el-icon><Odometer /></el-icon>
          <span>数据概览</span>
        </el-menu-item>
        <el-menu-item index="/admin/users">
          <el-icon><User /></el-icon>
          <span>用户管理</span>
        </el-menu-item>
        <el-menu-item index="/admin/reviews">
          <el-icon><Stamp /></el-icon>
          <span>题目审核</span>
        </el-menu-item>
        <el-menu-item index="/admin/problems">
          <el-icon><Collection /></el-icon>
          <span>题目管理</span>
        </el-menu-item>
        <el-menu-item index="/admin/classes">
          <el-icon><School /></el-icon>
          <span>班级管理</span>
        </el-menu-item>
        <el-menu-item index="/admin/courses">
          <el-icon><Reading /></el-icon>
          <span>课程管理</span>
        </el-menu-item>
        <el-menu-item index="/admin/assignments">
          <el-icon><Notebook /></el-icon>
          <span>作业管理</span>
        </el-menu-item>
        <el-menu-item index="/admin/contests">
          <el-icon><Trophy /></el-icon>
          <span>比赛管理</span>
        </el-menu-item>
        <el-menu-item index="/admin/settings">
          <el-icon><Setting /></el-icon>
          <span>系统配置</span>
        </el-menu-item>
      </el-menu>
    </el-aside>
    <el-container>
      <el-header class="header">
        <div class="page-title">{{ $route.meta.title }}</div>
        <div class="right">
          <NotificationBell />
          <PortalSwitcher />
          <el-dropdown @command="handleCommand">
            <span class="user">
              <el-icon><UserFilled /></el-icon>
              {{ auth.user?.name || auth.user?.username }}
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="profile">个人资料</el-dropdown-item>
                <el-dropdown-item command="logout" divided>退出登录</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>
      <el-main class="main">
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<script lang="ts">
import {
  Collection,
  Notebook,
  Odometer,
  Reading,
  School,
  Setting,
  Stamp,
  Trophy,
  User,
  UserFilled,
} from '@element-plus/icons-vue'
export default { components: { Odometer, School, Setting, Stamp, User, UserFilled } }
</script>

<style scoped>
.layout {
  height: 100vh;
}
.aside {
  background: #1f2d3d;
  overflow-x: hidden;
}
.logo {
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  background: #263445;
}
.logo-sub {
  color: #fff;
  font-weight: 600;
  font-size: 14px;
}
.menu {
  border-right: none;
  background: #1f2d3d;
}
.menu :deep(.el-menu-item) {
  color: #bfcbd9;
}
.menu :deep(.el-menu-item.is-active),
.menu :deep(.el-menu-item:hover) {
  color: #fff;
  background: #263445;
}
.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid #e4e7ed;
  background: #fff;
}
.right {
  display: flex;
  align-items: center;
}
.page-title {
  font-size: 18px;
  font-weight: 600;
}
.user {
  display: flex;
  align-items: center;
  gap: 4px;
  cursor: pointer;
  color: #303133;
}
.main {
  background: #f5f7fa;
}
</style>
