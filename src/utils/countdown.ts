// 作业/比赛截止状态与剩余时间
export interface DeadlineInfo {
  label: string
  type: 'info' | 'warning' | 'danger' | 'success'
  urgent: boolean
}

function fmt(ms: number): string {
  const d = Math.floor(ms / 86400000)
  const h = Math.floor((ms % 86400000) / 3600000)
  const m = Math.floor((ms % 3600000) / 60000)
  if (d > 0) return `${d}天${h}小时`
  if (h > 0) return `${h}小时${m}分`
  return `${m}分钟`
}

export function deadlineOf(startTime: string, endTime: string): DeadlineInfo {
  const now = Date.now()
  const start = new Date(startTime).getTime()
  const end = new Date(endTime).getTime()
  if (now < start) {
    return { label: `距开始 ${fmt(start - now)}`, type: 'info', urgent: false }
  }
  if (now > end) return { label: '已截止', type: 'danger', urgent: true }
  const remain = end - now
  const urgent = remain < 24 * 3600 * 1000
  return { label: `剩余 ${fmt(remain)}`, type: urgent ? 'warning' : 'success', urgent }
}
