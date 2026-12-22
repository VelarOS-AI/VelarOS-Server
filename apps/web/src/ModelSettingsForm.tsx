import { useRef, useState } from 'react'
import { Button } from '@velaros-ai/ui/primitives/buttons/Button'
import { Input } from '@velaros-ai/ui/primitives/forms/Input'
import { Select } from '@velaros-ai/ui/primitives/forms/Select'
import type { ModelSettings } from '../../../packages/contracts/src/index.js'
import { ModelProviderPresets } from '../../../packages/model-config/src/providers.js'
import { request } from './api.js'
import { useModelCatalog } from './useModelCatalog.js'

const CustomModel = '__custom_model__'

export function ModelSettingsForm({
  model,
  csrf,
  onSaved,
}: {
  model: ModelSettings
  csrf: string
  onSaved(value: ModelSettings): void
}): React.ReactElement {
  const [provider, setProvider] = useState(model.provider)
  const [baseUrl, setBaseUrl] = useState(model.baseUrl)
  const [name, setName] = useState(model.model)
  const [customAddress, setCustomAddress] = useState(() => {
    const current = ModelProviderPresets.find((entry) => entry.id === model.provider)
    return Boolean(current?.customEndpoint || model.baseUrl !== current?.baseUrl)
  })
  const [customModel, setCustomModel] = useState(false)
  const [editingConnection, setEditingConnection] = useState(false)
  const [apiKey, setApiKey] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const pending = useRef(false)
  const preset = ModelProviderPresets.find((entry) => entry.id === provider)
  const keepKey = model.hasApiKey && provider === model.provider && baseUrl.trim() === model.baseUrl
  const catalog = useModelCatalog({
    enabled: !editingConnection,
    csrf,
    provider,
    baseUrl,
    apiKey,
    keepKey,
    catalogWithoutKey: preset?.catalogWithoutKey ?? false,
  })
  const usingCustomModel =
    customModel || Boolean(name && !catalog.models.some((entry) => entry.id === name))
  return (
    <form
      className="model-settings-form"
      onChange={() => setSaved(false)}
      onSubmit={(event) => {
        event.preventDefault()
        if (pending.current) return
        pending.current = true
        setSaving(true)
        setError(null)
        setSaved(false)
        void request<ModelSettings>('/api/settings/model', csrf, 'PUT', {
          provider,
          baseUrl: baseUrl.trim(),
          model: name.trim(),
          ...(apiKey ? { apiKey } : {}),
        })
          .then((value) => {
            onSaved(value)
            setApiKey('')
            setSaved(true)
          })
          .catch((failure: unknown) => {
            setError(failure instanceof Error ? failure.message : '保存失败')
          })
          .finally(() => {
            pending.current = false
            setSaving(false)
          })
      }}
    >
      <div className="model-field">
        <div className="model-field-heading">
          <label htmlFor="model-provider">服务商</label>
          {!preset?.customEndpoint && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="model-custom-address"
              disabled={saving}
              onClick={() => {
                setSaved(false)
                setCustomAddress(!customAddress)
                if (customAddress && preset) setBaseUrl(preset.baseUrl)
              }}
            >
              {customAddress ? '使用默认地址' : '自定义地址'}
            </Button>
          )}
        </div>
        <Select
          id="model-provider"
          value={provider}
          disabled={saving}
          searchable
          searchPlaceholder="搜索服务商"
          onChange={(value) => {
            const next = ModelProviderPresets.find((entry) => entry.id === value)
            if (!next) return
            setSaved(false)
            setProvider(next.id)
            setBaseUrl(next.baseUrl)
            setName('')
            setCustomAddress(next.customEndpoint)
            setCustomModel(false)
            setApiKey('')
            setError(null)
          }}
          options={ModelProviderPresets.map((entry) => ({
            value: entry.id,
            label: entry.label,
          }))}
        />
      </div>
      {customAddress && (
        <label>
          服务地址
          <Input
            type="url"
            required
            value={baseUrl}
            onFocus={() => setEditingConnection(true)}
            onBlur={() => setEditingConnection(false)}
            disabled={saving}
            onChange={(event) => setBaseUrl(event.target.value)}
          />
        </label>
      )}
      <label>
        API 密钥
        <Input
          type="password"
          required={!keepKey}
          autoComplete="off"
          maxLength={4096}
          value={apiKey}
          onFocus={() => setEditingConnection(true)}
          onBlur={() => setEditingConnection(false)}
          disabled={saving}
          placeholder={keepKey ? '已配置，留空保留' : '输入此服务商的 API 密钥'}
          onChange={(event) => setApiKey(event.target.value)}
        />
      </label>
      <div className="model-field">
        <div className="model-field-heading">
          <label htmlFor="model-name">模型</label>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="model-custom-address"
            disabled={saving || !catalog.ready || catalog.loading}
            onClick={catalog.refresh}
          >
            {catalog.loading ? '获取中…' : '刷新列表'}
          </Button>
        </div>
        <Select
          id="model-name"
          value={usingCustomModel ? CustomModel : name || undefined}
          placeholder={
            editingConnection
              ? '完成填写后获取模型'
              : catalog.loading
                ? '获取中…'
                : catalog.ready
                  ? '选择模型'
                  : '先填写密钥'
          }
          disabled={saving}
          searchable
          searchPlaceholder="搜索模型"
          options={[
            ...catalog.models.map((entry) => ({ value: entry.id, label: entry.label })),
            { value: CustomModel, label: '自定义模型…' },
          ]}
          onChange={(value) => {
            setSaved(false)
            setCustomModel(value === CustomModel)
            setName(value === CustomModel ? '' : value)
          }}
        />
        {catalog.error && (
          <span role="status" className="model-catalog-error">
            {catalog.error}
          </span>
        )}
      </div>
      {usingCustomModel && (
        <label>
          自定义模型
          <Input
            required
            maxLength={160}
            value={name}
            disabled={saving}
            placeholder="服务商提供的模型 ID"
            onChange={(event) => setName(event.target.value)}
          />
        </label>
      )}
      {error && (
        <p role="alert" className="error-text">
          {error}
        </p>
      )}
      <div className="model-settings-actions">
        {saved && <span role="status">模型配置已保存</span>}
        <Button type="submit" disabled={saving || !name.trim()}>
          {saving ? '保存中…' : '保存模型配置'}
        </Button>
      </div>
    </form>
  )
}
