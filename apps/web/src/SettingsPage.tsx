import { useEffect, useRef, useState } from 'react'
import { Button } from '@velaros-ai/ui/primitives/buttons/Button'
import { Select } from '@velaros-ai/ui/primitives/forms/Select'
import { Switch } from '@velaros-ai/ui/primitives/forms/Switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@velaros-ai/ui/primitives/layout/Tabs'
import {
  SettingsCard,
  SettingsRow,
  SettingsSection,
  SettingsStatus,
} from '@velaros-ai/ui/product/layout/Settings'
import {
  ThinkingDepths,
  type ModelSettings,
  type ServerInfo,
} from '../../../packages/contracts/src/index.js'
import { thinkingDepthLabels, type useConversationPreferences } from './conversation-preferences.js'
import { ModelSettingsForm } from './ModelSettingsForm.js'

export type SettingsTab = 'model' | 'preferences' | 'server'

const depthOptions = ThinkingDepths.map((value) => ({ value, label: thinkingDepthLabels[value] }))

function formatUptime(seconds: number): string {
  const minutes = Math.floor(seconds / 60)
  if (minutes === 0) return '不到 1 分钟'
  const days = Math.floor(minutes / 1440)
  const hours = Math.floor((minutes % 1440) / 60)
  return [days && `${days} 天`, hours && `${hours} 小时`, `${minutes % 60} 分钟`]
    .filter(Boolean)
    .join(' ')
}

const gib = (bytes: number): string => `${(bytes / 1024 ** 3).toFixed(1)} GiB`

export function SettingsPage({
  tab,
  onTabChange,
  info,
  csrf,
  preferences,
  onModelSaved,
  onRefresh,
  onBack,
  onLogout,
  loggingOut,
}: {
  tab: SettingsTab
  onTabChange(tab: SettingsTab): void
  info: ServerInfo | null
  csrf: string
  preferences: ReturnType<typeof useConversationPreferences>
  onModelSaved(value: ModelSettings): void
  onRefresh(): Promise<void>
  onBack(): void
  onLogout(): void
  loggingOut: boolean
}): React.ReactElement {
  const heading = useRef<HTMLHeadingElement>(null)
  const [refreshing, setRefreshing] = useState(false)
  useEffect(() => heading.current?.focus(), [])

  const refresh = async (): Promise<void> => {
    setRefreshing(true)
    try {
      await onRefresh()
    } finally {
      setRefreshing(false)
    }
  }

  return (
    <section className="settings-page" aria-labelledby="settings-title">
      <div className="settings-inner">
        <header className="settings-header">
          <h1 id="settings-title" ref={heading} tabIndex={-1}>
            设置
          </h1>
          <Button variant="ghost" size="sm" onClick={onBack}>
            返回会话
          </Button>
        </header>
        <Tabs value={tab} onValueChange={(value) => onTabChange(value as SettingsTab)}>
          <TabsList className="settings-tabs" aria-label="设置分类">
            <TabsTrigger value="model">模型</TabsTrigger>
            <TabsTrigger value="preferences">偏好</TabsTrigger>
            <TabsTrigger value="server">服务器</TabsTrigger>
          </TabsList>
          <TabsContent value="model" className="settings-content">
            <SettingsSection title="模型连接" description="此配置用于服务器上的新对话请求。">
              <SettingsCard className="settings-model-card">
                {info ? (
                  <ModelSettingsForm model={info.model} csrf={csrf} onSaved={onModelSaved} />
                ) : (
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={refreshing}
                    onClick={() => void refresh()}
                  >
                    {refreshing ? '正在读取配置…' : '读取模型配置'}
                  </Button>
                )}
              </SettingsCard>
            </SettingsSection>
          </TabsContent>
          <TabsContent value="preferences" className="settings-content">
            <SettingsSection title="会话偏好" description="偏好保存在当前浏览器。">
              <SettingsCard>
                <SettingsRow title="思考深度" description="应用于之后发送的消息。">
                  <Select
                    aria-label="思考深度"
                    size="sm"
                    value={preferences.thinkingDepth}
                    options={depthOptions}
                    onChange={(value) => {
                      const depth = ThinkingDepths.find((entry) => entry === value)
                      if (depth) preferences.setThinkingDepth(depth)
                    }}
                  />
                </SettingsRow>
                <SettingsRow title="显示思考过程" description="展开模型提供的思考摘要。">
                  <Switch
                    aria-label="显示思考过程"
                    checked={preferences.showThinking}
                    onCheckedChange={preferences.setShowThinking}
                  />
                </SettingsRow>
              </SettingsCard>
            </SettingsSection>
          </TabsContent>
          <TabsContent value="server" className="settings-content">
            <SettingsSection
              title="主机状态"
              titleAddon={
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={refreshing}
                  onClick={() => void refresh()}
                >
                  {refreshing ? '刷新中…' : '刷新状态'}
                </Button>
              }
            >
              {info ? (
                <SettingsCard className="settings-server-card">
                  <SettingsRow title="主机" description={info.platform}>
                    {info.hostname}
                  </SettingsRow>
                  <SettingsRow title="主机运行时间">{formatUptime(info.uptimeSeconds)}</SettingsRow>
                  <SettingsRow title="可用内存" description="相对于主机总内存。">
                    {gib(info.memory.availableBytes)} / {gib(info.memory.totalBytes)}
                  </SettingsRow>
                  <SettingsRow title="Agent 执行" description={info.execution.reason ?? undefined}>
                    <SettingsStatus tone={info.execution.available ? 'success' : 'warning'}>
                      {info.execution.available ? '可用' : '不可用'}
                    </SettingsStatus>
                  </SettingsRow>
                  <SettingsRow title="终端" description={info.terminal.reason ?? undefined}>
                    <SettingsStatus tone={info.terminal.available ? 'success' : 'warning'}>
                      {info.terminal.available ? '可用' : '不可用'}
                    </SettingsStatus>
                  </SettingsRow>
                  <SettingsRow title="允许访问的文件根" control="block">
                    <ul className="settings-roots">
                      {info.roots.map((root) => (
                        <li key={root}>
                          <code>{root}</code>
                        </li>
                      ))}
                    </ul>
                  </SettingsRow>
                </SettingsCard>
              ) : (
                <p role="status">暂未取得主机状态</p>
              )}
            </SettingsSection>
            <SettingsSection title="访问会话">
              <SettingsCard>
                <SettingsRow title="退出登录" description="结束当前浏览器的登录会话。">
                  <Button variant="outline" size="sm" disabled={loggingOut} onClick={onLogout}>
                    {loggingOut ? '正在退出…' : '退出登录'}
                  </Button>
                </SettingsRow>
              </SettingsCard>
            </SettingsSection>
          </TabsContent>
        </Tabs>
      </div>
    </section>
  )
}
