// 成绩单打印（浏览器打印 → 另存为 PDF）
export interface ScoreRow {
  rank: number
  name: string
  score: number
}

export function printScoreReport(title: string, rows: ScoreRow[], summary: string) {
  const win = window.open('', '_blank', 'width=800,height=600')
  if (!win) {
    alert('请允许浏览器弹出窗口，以便打印成绩单')
    return
  }
  const now = new Date().toLocaleString('zh-CN')
  const body = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<title>${title}</title>
<style>
  * { box-sizing: border-box; }
  body { font-family: "Microsoft YaHei", "PingFang SC", sans-serif; padding: 28px; color: #303133; }
  h2 { text-align: center; margin: 0 0 6px; font-size: 22px; }
  .meta { text-align: center; color: #909399; font-size: 13px; margin-bottom: 20px; }
  .sum { margin-bottom: 18px; padding: 12px 16px; background: #f8faff; border: 1px solid #d9e4ff; border-radius: 6px; font-size: 14px; }
  table { width: 100%; border-collapse: collapse; }
  th, td { border: 1px solid #dcdfe6; padding: 8px 12px; text-align: center; font-size: 14px; }
  th { background: #f5f7fa; font-weight: 600; }
  .foot { margin-top: 24px; text-align: right; color: #909399; font-size: 12px; }
  @media print {
    body { padding: 0; }
  }
</style>
</head>
<body>
  <h2>${title}</h2>
  <div class="meta">HiCodi ITP 信息学竞赛教学与练习平台 · 生成时间：${now}</div>
  <div class="sum">${summary}</div>
  <table>
    <thead><tr><th style="width:80px">名次</th><th>姓名</th><th style="width:120px">总分</th></tr></thead>
    <tbody>${rows
      .map((r) => `<tr><td>${r.rank}</td><td>${r.name}</td><td>${r.score}</td></tr>`)
      .join('')}</tbody>
  </table>
  <div class="foot">共 ${rows.length} 人</div>
</body>
</html>`
  win.document.open()
  win.document.write(body)
  win.document.close()
  win.focus()
  // 等待渲染完成后触发打印
  setTimeout(() => win.print(), 400)
}
