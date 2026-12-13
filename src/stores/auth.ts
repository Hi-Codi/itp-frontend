import { defineStore } from 'pinia'

import http from '@/api/http'

export interface UserInfo {
  id: number
  username: string
  name: string
  email?: string
  role: string
  classId?: number | null
}

interface AuthResponse {
  token: string
  user: UserInfo
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: localStorage.getItem('hicodi_token') || '',
    user: JSON.parse(localStorage.getItem('hicodi_user') || 'null') as UserInfo | null,
  }),
  getters: {
    isLoggedIn: (state) => !!state.token,
    role: (state) => state.user?.role ?? '',
  },
  actions: {
    setAuth(token: string, user: UserInfo) {
      this.token = token
      this.user = user
      localStorage.setItem('hicodi_token', token)
      localStorage.setItem('hicodi_user', JSON.stringify(user))
    },
    async login(username: string, password: string) {
      const data = await http.post<AuthResponse>('/auth/login', { username, password })
      this.setAuth(data.token, data.user)
    },
    async fetchMe() {
      const data = await http.get<UserInfo>('/auth/me')
      this.user = data
      localStorage.setItem('hicodi_user', JSON.stringify(data))
    },
    logout() {
      this.token = ''
      this.user = null
      localStorage.removeItem('hicodi_token')
      localStorage.removeItem('hicodi_user')
    },
  },
})
