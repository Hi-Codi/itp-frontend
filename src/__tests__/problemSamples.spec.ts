import { describe, expect, it } from 'vitest'

import { mergeTestCases, splitTestCases } from '../utils/problemSamples'

describe('题目样例数据工具', () => {
  it('拆分样例与隐藏测试点', () => {
    const result = splitTestCases([
      { id: 1, input: '1 2', expectedOutput: '3', isSample: true },
      { id: 2, input: '5 6', expectedOutput: '11', isSample: false },
      { id: 3, input: '7 8', expectedOutput: '15', isSample: true }
    ])
    expect(result.samples).toEqual([
      { id: 1, input: '1 2', expectedOutput: '3' },
      { id: 3, input: '7 8', expectedOutput: '15' }
    ])
    expect(result.hidden).toEqual([{ id: 2, input: '5 6', expectedOutput: '11' }])
  })

  it('没有样例测试点时回退到旧字段', () => {
    const result = splitTestCases(
      [{ id: 1, input: '5 6', expectedOutput: '11', isSample: false }],
      '1 2',
      '3'
    )
    expect(result.samples).toEqual([{ input: '1 2', expectedOutput: '3' }])
    expect(result.hidden).toHaveLength(1)
  })

  it('合并时样例在前、隐藏在后并重新编号', () => {
    const result = mergeTestCases(
      [
        { id: 10, input: 'a', expectedOutput: '1' },
        { input: 'b', expectedOutput: '2' }
      ],
      [{ id: 20, input: 'c', expectedOutput: '3' }]
    )
    expect(result).toEqual([
      { id: 10, input: 'a', expectedOutput: '1', isSample: true, sortOrder: 0 },
      { id: undefined, input: 'b', expectedOutput: '2', isSample: true, sortOrder: 1 },
      { id: 20, input: 'c', expectedOutput: '3', isSample: false, sortOrder: 2 }
    ])
  })
})
