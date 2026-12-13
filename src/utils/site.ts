import http from '@/api/http'

export const DEFAULT_SITE_NAME = '嗨扣迪'

const KEY = 'hicodi_site_name'

export function getSiteName(): string {
  return localStorage.getItem(KEY) || DEFAULT_SITE_NAME
}

export interface SiteSettings {
  name: string
  logo: string
}

/** 从后端公开配置加载站点品牌设置（站点名、Logo），并缓存站点名 */
export async function loadSiteSettings(): Promise<SiteSettings> {
  try {
    const data = await http.get<{ site_name?: string; site_logo?: string }>('/settings/public')
    const name = data.site_name || DEFAULT_SITE_NAME
    const logo = data.site_logo || ''
    localStorage.setItem(KEY, name)
    setFavicon(logo)
    return { name, logo }
  } catch {
    return { name: DEFAULT_SITE_NAME, logo: '' }
  }
}

/** 根据站点 Logo 动态设置浏览器标签页 favicon */
export function setFavicon(logo: string) {
  const href = logo || '/favicon.ico'
  let link = document.querySelector<HTMLLinkElement>("link[rel~='icon']")
  if (!link) {
    link = document.createElement('link')
    link.rel = 'icon'
    document.head.appendChild(link)
  }
  link.href = href
}
