export interface EditableTestCase {
  id?: number
  input: string
  expectedOutput: string
}

export interface TestCaseLike extends EditableTestCase {
  isSample: boolean
}

export interface TestCasePayload {
  id?: number
  input: string
  expectedOutput: string
  isSample: boolean
  sortOrder: number
}

export function splitTestCases(
  cases: TestCaseLike[],
  fallbackInput = '',
  fallbackOutput = '',
): { samples: EditableTestCase[]; hidden: EditableTestCase[] } {
  const samples = cases
    .filter((item) => item.isSample)
    .map((item) => ({
      ...(item.id !== undefined ? { id: item.id } : {}),
      input: item.input,
      expectedOutput: item.expectedOutput,
    }))
  const hidden = cases
    .filter((item) => !item.isSample)
    .map((item) => ({
      ...(item.id !== undefined ? { id: item.id } : {}),
      input: item.input,
      expectedOutput: item.expectedOutput,
    }))

  // 兼容旧题目：只有 sampleInput/sampleOutput，没有 isSample=true 的测试点
  if (!samples.length && (fallbackInput || fallbackOutput)) {
    samples.push({ input: fallbackInput, expectedOutput: fallbackOutput })
  }

  return { samples, hidden }
}

export function mergeTestCases(
  samples: EditableTestCase[],
  hidden: EditableTestCase[],
): TestCasePayload[] {
  return [
    ...samples.map((item, index) => ({
      id: item.id,
      input: item.input,
      expectedOutput: item.expectedOutput,
      isSample: true,
      sortOrder: index,
    })),
    ...hidden.map((item, index) => ({
      id: item.id,
      input: item.input,
      expectedOutput: item.expectedOutput,
      isSample: false,
      sortOrder: samples.length + index,
    })),
  ]
}
