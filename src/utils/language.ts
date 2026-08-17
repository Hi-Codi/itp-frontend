// 判题语言显示名映射
export function languageLabel(lang: string): string {
  switch (lang) {
    case 'cpp':
      return 'C++'
    case 'python':
      return 'Python'
    case 'java':
      return 'Java'
    case 'go':
      return 'Go'
    default:
      return lang || 'C++'
  }
}
