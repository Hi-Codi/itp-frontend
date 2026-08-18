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
    case 'rust':
      return 'Rust'
    case 'pascal':
      return 'Pascal'
    default:
      return lang || 'C++'
  }
}
