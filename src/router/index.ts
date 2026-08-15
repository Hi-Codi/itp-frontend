import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'

import { useAuthStore } from '@/stores/auth'
import { getSiteName } from '@/utils/site'

declare module 'vue-router' {
  interface RouteMeta {
    requiresAuth?: boolean
    roles?: string[]
    title?: string
  }
}

const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    component: () => import('@/layouts/AuthLayout.vue'),
    children: [
      {
        path: '',
        name: 'login',
        component: () => import('@/views/auth/Login.vue'),
        meta: { title: '登录' },
      },
    ],
  },
  {
    path: '/',
    component: () => import('@/layouts/StudentLayout.vue'),
    meta: { requiresAuth: true, roles: ['student', 'teacher', 'admin'] },
    redirect: '/student/problems',
    children: [
      {
        path: 'student/problems',
        name: 'student-problems',
        component: () => import('@/views/student/ProblemList.vue'),
        meta: { title: '题库' },
      },
      {
        path: 'student/problems/:id',
        name: 'student-problem-detail',
        component: () => import('@/views/student/ProblemDetail.vue'),
        meta: { title: '题目详情' },
      },
      {
        path: 'student/submissions',
        name: 'student-submissions',
        component: () => import('@/views/student/SubmissionList.vue'),
        meta: { title: '提交记录' },
      },
      {
        path: 'student/submissions/:id',
        name: 'student-submission-detail',
        component: () => import('@/views/student/SubmissionDetail.vue'),
        meta: { title: '提交详情' },
      },
      {
        path: 'student/assignments',
        name: 'student-assignments',
        component: () => import('@/views/student/AssignmentList.vue'),
        meta: { title: '作业' },
      },
      {
        path: 'student/assignments/:id',
        name: 'student-assignment-detail',
        component: () => import('@/views/student/AssignmentDetail.vue'),
        meta: { title: '作业详情' },
      },
      {
        path: 'student/contests',
        name: 'student-contests',
        component: () => import('@/views/student/ContestList.vue'),
        meta: { title: '模拟赛' },
      },
      {
        path: 'student/contests/:id',
        name: 'student-contest-detail',
        component: () => import('@/views/student/ContestDetail.vue'),
        meta: { title: '比赛详情' },
      },
      {
        path: 'student/courses',
        name: 'student-courses',
        component: () => import('@/views/student/CourseList.vue'),
        meta: { title: '课程' },
      },
      {
        path: 'student/courses/:id',
        name: 'student-course-detail',
        component: () => import('@/views/student/CourseDetail.vue'),
        meta: { title: '课程详情' },
      },
      {
        path: 'student/profile',
        name: 'student-profile',
        component: () => import('@/views/student/Profile.vue'),
        meta: { title: '个人中心' },
      },
    ],
  },
  {
    path: '/teacher',
    component: () => import('@/layouts/TeacherLayout.vue'),
    meta: { requiresAuth: true, roles: ['teacher', 'admin'] },
    redirect: '/teacher/problems',
    children: [
      {
        path: 'problems',
        name: 'teacher-problems',
        component: () => import('@/views/teacher/ProblemManage.vue'),
        meta: { title: '题库管理' },
      },
      {
        path: 'problem/edit/:id?',
        name: 'teacher-problem-edit',
        component: () => import('@/views/teacher/ProblemEdit.vue'),
        meta: { title: '题目编辑' },
      },
      {
        path: 'assignments',
        name: 'teacher-assignments',
        component: () => import('@/views/teacher/AssignmentManage.vue'),
        meta: { title: '作业管理' },
      },
      {
        path: 'contests',
        name: 'teacher-contests',
        component: () => import('@/views/teacher/ContestManage.vue'),
        meta: { title: '模拟赛管理' },
      },
      {
        path: 'courses',
        name: 'teacher-courses',
        component: () => import('@/views/teacher/CourseManage.vue'),
        meta: { title: '我的课程', roles: ['teacher'] },
      },
      {
        path: 'classes',
        name: 'teacher-classes',
        component: () => import('@/views/teacher/ClassManage.vue'),
        meta: { title: '我的班级', roles: ['teacher'] },
      },
      {
        path: 'stats',
        name: 'teacher-stats',
        component: () => import('@/views/teacher/Stats.vue'),
        meta: { title: '学生统计' },
      },
      {
        path: 'templates',
        name: 'teacher-templates',
        component: () => import('@/views/teacher/ProblemTemplateManage.vue'),
        meta: { title: '题组模板' },
      },
      {
        path: 'profile',
        name: 'teacher-profile',
        component: () => import('@/views/teacher/Profile.vue'),
        meta: { title: '个人资料' },
      },
    ],
  },
  {
    path: '/admin',
    component: () => import('@/layouts/AdminLayout.vue'),
    meta: { requiresAuth: true, roles: ['admin'] },
    redirect: '/admin/overview',
    children: [
      {
        path: 'overview',
        name: 'admin-overview',
        component: () => import('@/views/admin/Overview.vue'),
        meta: { title: '数据概览' },
      },
      {
        path: 'users',
        name: 'admin-users',
        component: () => import('@/views/admin/UserManage.vue'),
        meta: { title: '用户管理' },
      },
      {
        path: 'reviews',
        name: 'admin-reviews',
        component: () => import('@/views/admin/ReviewManage.vue'),
        meta: { title: '题目审核' },
      },
      {
        path: 'classes',
        name: 'admin-classes',
        component: () => import('@/views/admin/ClassManage.vue'),
        meta: { title: '班级管理' },
      },
      {
        path: 'problems',
        name: 'admin-problems',
        component: () => import('@/views/teacher/ProblemManage.vue'),
        meta: { title: '题目管理' },
      },
      {
        path: 'tags',
        name: 'admin-tags',
        component: () => import('@/views/admin/TagManage.vue'),
        meta: { title: '标签管理' },
      },
      {
        path: 'recycle',
        name: 'admin-recycle',
        component: () => import('@/views/admin/RecycleBin.vue'),
        meta: { title: '回收站' },
      },
      {
        path: 'courses',
        name: 'admin-courses',
        component: () => import('@/views/teacher/CourseManage.vue'),
        meta: { title: '课程管理' },
      },
      {
        path: 'assignments',
        name: 'admin-assignments',
        component: () => import('@/views/teacher/AssignmentManage.vue'),
        meta: { title: '作业管理' },
      },
      {
        path: 'contests',
        name: 'admin-contests',
        component: () => import('@/views/teacher/ContestManage.vue'),
        meta: { title: '比赛管理' },
      },
      {
        path: 'announcements',
        name: 'admin-announcements',
        component: () => import('@/views/admin/AnnouncementManage.vue'),
        meta: { title: '公告管理' },
      },
      {
        path: 'logs',
        name: 'admin-logs',
        component: () => import('@/views/admin/AuditLogs.vue'),
        meta: { title: '操作日志' },
      },
      {
        path: 'settings',
        name: 'admin-settings',
        component: () => import('@/views/admin/Settings.vue'),
        meta: { title: '系统配置' },
      },
      {
        path: 'profile',
        name: 'admin-profile',
        component: () => import('@/views/admin/Profile.vue'),
        meta: { title: '个人资料' },
      },
    ],
  },
  { path: '/:pathMatch(.*)*', redirect: '/' },
]

const homeByRole: Record<string, string> = {
  student: '/student/problems',
  teacher: '/teacher/problems',
  admin: '/admin/overview',
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

router.beforeEach((to) => {
  const auth = useAuthStore()

  if (to.meta.requiresAuth && !auth.isLoggedIn) {
    return { path: '/login', query: { redirect: to.fullPath } }
  }
  if (auth.isLoggedIn && (to.path === '/login' || to.path === '/register')) {
    return homeByRole[auth.role] || '/'
  }
  if (to.meta.roles && auth.isLoggedIn && !to.meta.roles.includes(auth.role)) {
    return homeByRole[auth.role] || '/login'
  }
  document.title = to.meta.title ? `${to.meta.title} - ${getSiteName()}` : getSiteName()
  return true
})

export default router
