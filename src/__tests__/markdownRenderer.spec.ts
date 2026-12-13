import { describe, expect, it } from 'vitest'

import { mount } from '@vue/test-utils'

import MarkdownRenderer from '../components/MarkdownRenderer.vue'

describe('MarkdownRenderer', () => {
  it('renders markdown headings and emphasis as html', () => {
    const wrapper = mount(MarkdownRenderer, {
      props: { content: '# 课程标题\n\n这是**重点**内容' },
    })
    expect(wrapper.find('h1').text()).toBe('课程标题')
    expect(wrapper.find('strong').text()).toBe('重点')
  })

  it('escapes raw html because html is disabled', () => {
    const wrapper = mount(MarkdownRenderer, {
      props: { content: '<script>alert(1)</script>' },
    })
    expect(wrapper.find('script').exists()).toBe(false)
    expect(wrapper.text()).toContain('<script>alert(1)</script>')
  })

  it('applies clamp class and max-height style when maxHeight is provided', () => {
    const wrapper = mount(MarkdownRenderer, {
      props: { content: '一行简介', maxHeight: 96 },
    })
    expect(wrapper.classes()).toContain('is-clamped')
    expect(wrapper.attributes('style')).toContain('max-height: 96px')
  })

  it('adds the link-disabled class while keeping links rendered', () => {
    const wrapper = mount(MarkdownRenderer, {
      props: { content: '[官网](https://example.com)', disableLinks: true },
    })
    expect(wrapper.classes()).toContain('is-link-disabled')
    const link = wrapper.find('a')
    expect(link.exists()).toBe(true)
    expect(link.text()).toBe('官网')
  })

  it('keeps default rendering untouched without the new options', () => {
    const wrapper = mount(MarkdownRenderer, { props: { content: '普通文本' } })
    expect(wrapper.classes()).not.toContain('is-clamped')
    expect(wrapper.classes()).not.toContain('is-link-disabled')
    expect(wrapper.attributes('style')).toBeUndefined()
  })
})
