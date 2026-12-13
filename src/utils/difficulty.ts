// 题目难度工具：1~10，1 最简单，10 最难
export type DiffTagType = 'success' | 'warning' | 'danger'

export function diffTag(d: number): { label: string; type: DiffTagType } {
  if (d <= 3) return { label: `难度 ${d}`, type: 'success' }
  if (d <= 6) return { label: `难度 ${d}`, type: 'warning' }
  return { label: `难度 ${d}`, type: 'danger' }
}

export function diffLabel(d: number): string {
  if (d <= 3) return '简单'
  if (d <= 6) return '中等'
  return '困难'
}

export const DIFF_LEVELS = Array.from({ length: 10 }, (_, i) => i + 1)
