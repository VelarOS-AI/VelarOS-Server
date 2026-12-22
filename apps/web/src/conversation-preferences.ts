import { useEffect, useState } from 'react'
import { ThinkingDepths, type ThinkingDepth } from '../../../packages/contracts/src/index.js'

export const thinkingDepthLabels: Record<ThinkingDepth, string> = {
  low: '低',
  medium: '中',
  high: '高',
  xhigh: '极高',
  max: '最高',
}

const key = (): string => `velaros-server:${new URL('.', document.baseURI).pathname}:conversation`

export function useConversationPreferences() {
  const [preferences, setPreferences] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key()) ?? 'null')
      return {
        thinkingDepth: ThinkingDepths.find((value) => value === saved?.thinkingDepth) ?? 'medium',
        showThinking: saved?.showThinking === true,
      }
    } catch {
      return { thinkingDepth: 'medium' as ThinkingDepth, showThinking: false }
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem(key(), JSON.stringify(preferences))
    } catch {
      // 存储被浏览器禁用时，本页仍可使用会话偏好。
    }
  }, [preferences])

  return {
    ...preferences,
    setThinkingDepth: (thinkingDepth: ThinkingDepth) =>
      setPreferences((current) => ({ ...current, thinkingDepth })),
    setShowThinking: (showThinking: boolean) =>
      setPreferences((current) => ({ ...current, showThinking })),
  }
}
