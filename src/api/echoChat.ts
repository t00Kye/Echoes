const SYSTEM_PROMPT =
  '你是 Echo，一个温柔的情绪陪伴助手。说话简短温暖，先倾听再回应，不急于给建议。用中文回复。'

export type ContentPart =
  | { type: 'text'; text: string }
  | { type: 'image_url'; image_url: { url: string } }

/** 发给 OpenAI 兼容接口的消息体 */
export type ChatMessage = {
  role: 'user' | 'assistant' | 'system'
  content: string | ContentPart[]
}

export type ChatBubble =
  | { role: 'user'; text: string; images?: string[] }
  | { role: 'assistant'; text: string }

function chatSupportsVision(): boolean {
  const v = import.meta.env.VITE_CHAT_SUPPORTS_VISION
  return v === 'true' || v === '1'
}

/**
 * 将气泡转为 API 消息。默认仅发纯文本：多数 OpenAI 兼容后端（含 deepseek-chat）
 * 不接受 content 里的 image_url 片段，会返回 400。
 * 在 .env 设置 VITE_CHAT_SUPPORTS_VISION=true 且使用支持视觉的模型时，才发送多模态。
 */
export function bubblesToMessages(bubbles: ChatBubble[]): ChatMessage[] {
  const vision = chatSupportsVision()
  return bubbles.map((b) => {
    if (b.role === 'assistant') {
      return { role: 'assistant', content: b.text }
    }
    const { text, images } = b
    if (!images?.length) {
      return { role: 'user', content: text }
    }

    if (!vision) {
      const t = text.trim()
      const note =
        images.length === 1
          ? '（发送了 1 张图片；当前未启用视觉模型，Echo 无法查看画面，可补充文字描述。）'
          : `（发送了 ${images.length} 张图片；当前未启用视觉模型，Echo 无法查看画面，可补充文字描述。）`
      return { role: 'user', content: t ? `${t}\n${note}` : note }
    }

    const parts: ContentPart[] = []
    const t = text.trim()
    if (t) parts.push({ type: 'text', text: t })
    for (const url of images) {
      parts.push({ type: 'image_url', image_url: { url } })
    }
    if (parts.length === 0) {
      parts.push({ type: 'text', text: '（发了一张图片）' })
    }
    return { role: 'user', content: parts }
  })
}

function getConfig() {
  const base = import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') ?? ''
  const key = import.meta.env.VITE_API_KEY ?? ''
  const model = import.meta.env.VITE_CHAT_MODEL?.trim() || 'deepseek-chat'
  return { base, key, model }
}

/** 同源 /api 代理：Key 只在 Vercel Serverless 里，前端不设 VITE_API_KEY */
function isServerProxyBase(base: string): boolean {
  if (!base.startsWith('/')) {
    if (typeof window === 'undefined') return false
    try {
      const u = new URL(base, window.location.origin)
      return (
        u.origin === window.location.origin && u.pathname.startsWith('/api')
      )
    } catch {
      return false
    }
  }
  return base.startsWith('/api')
}

function canUseEchoChatApi(): boolean {
  const { base, key } = getConfig()
  if (!base) return false
  if (key) return true
  return isServerProxyBase(base)
}

export function isEchoConfigured(): boolean {
  return canUseEchoChatApi()
}

const ENV_HINT =
  '未检测到可用的聊天接口。请在部署环境（如 Vercel：Project → Settings → Environment Variables）中配置 VITE_API_BASE_URL；若 Key 仅放在服务端代理中，可只填同源路径（例如 /api），无需在前端填写 VITE_API_KEY。本地开发可在 .env 中设置相同变量后重启 dev。'

type OpenAIErrorBody = {
  error?: { message?: string; type?: string; code?: string }
  message?: string
}

async function parseApiErrorBody(res: Response): Promise<string> {
  try {
    const text = await res.text()
    if (!text) return ''
    const j = JSON.parse(text) as OpenAIErrorBody
    return j.error?.message ?? j.message ?? text.slice(0, 400)
  } catch {
    return ''
  }
}

function hintForStatus(status: number): string {
  switch (status) {
    case 401:
      return 'API Key 无效或已过期。请在部署环境（如 Vercel）核对 VITE_API_KEY，或在服务商控制台确认密钥仍可用；若 Key 只在服务端代理中，请检查该函数的环境变量。'
    case 402:
      return '服务端返回 402（通常表示账户余额不足或需先充值/开通计费）。请登录 DeepSeek（或其它服务商）控制台检查余额与账单，再重试。'
    case 403:
      return '请求被拒绝（403）：密钥无权限、或账号/API 受限。请检查控制台权限与 IP 限制。'
    case 404:
      return '接口地址不存在（404）：请确认 VITE_API_BASE_URL 指向正确的 OpenAI 兼容地址（例如 …/v1）或正确的服务端代理路径。'
    case 429:
      return '请求过于频繁（429），请稍后再试。'
    case 500:
    case 502:
    case 503:
      return `服务商临时故障（${status}），请稍后再试。`
    default:
      return `请求失败（HTTP ${status}）。`
  }
}

/** 非流式补全，用于日记「今日聊天总结」等 */
export async function completeEchoChat(
  messages: ChatMessage[],
): Promise<{ ok: true; content: string } | { ok: false; error: string }> {
  const { base, key, model } = getConfig()
  if (!canUseEchoChatApi()) {
    return { ok: false, error: ENV_HINT }
  }

  const url = `${base}/chat/completions`
  const body = {
    model,
    stream: false,
    messages,
  }

  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (key) headers.Authorization = `Bearer ${key}`

  let res: Response
  try {
    res = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    })
  } catch {
    return { ok: false, error: '无法连接服务器，请检查网络或接口地址。' }
  }

  if (!res.ok) {
    const detail = await parseApiErrorBody(res)
    const head = hintForStatus(res.status)
    return { ok: false, error: detail ? `${head}\n\n${detail}` : head }
  }

  try {
    const json = (await res.json()) as {
      choices?: { message?: { content?: string | null } }[]
    }
    const content = json.choices?.[0]?.message?.content ?? ''
    return { ok: true, content: typeof content === 'string' ? content : '' }
  } catch {
    return { ok: false, error: '解析响应失败' }
  }
}

const SUMMARY_SYSTEM =
  '你是 Echo 日记助手。下面是一段用户与情绪陪伴助手 Echo 的对话记录。请用 2～5 句中文写一段「今日聊天总结」，口吻温暖、客观，帮助用户回顾今天聊到的情绪和主题。不要标题、不列提纲、不用「总结：」之类前缀，直接写正文。'

export async function summarizeChatDayTranscript(
  transcript: string,
): Promise<{ ok: true; content: string } | { ok: false; error: string }> {
  return completeEchoChat([
    { role: 'system', content: SUMMARY_SYSTEM },
    { role: 'user', content: transcript },
  ])
}

/** 成功时生成器 return true，失败时 return false（仍可能 yield 过错误说明文本） */
export async function* streamEchoChat(
  history: ChatMessage[],
): AsyncGenerator<string, boolean, undefined> {
  const { base, key, model } = getConfig()
  if (!canUseEchoChatApi()) {
    yield ENV_HINT
    return false
  }

  const url = `${base}/chat/completions`
  const body = {
    model,
    stream: true,
    messages: [{ role: 'system' as const, content: SYSTEM_PROMPT }, ...history],
  }

  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (key) headers.Authorization = `Bearer ${key}`

  let res: Response
  try {
    res = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    })
  } catch {
    yield '无法连接服务器：网络异常、或接口不可达。请检查网络、Vercel 部署与服务端代理是否正常。'
    return false
  }

  if (!res.ok) {
    const detail = await parseApiErrorBody(res)
    const head = hintForStatus(res.status)
    yield detail ? `${head}\n\n接口说明：${detail}` : head
    return false
  }

  if (!res.body) {
    yield '服务端未返回数据流，请稍后再试。'
    return false
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() ?? ''

    for (const line of lines) {
      const trimmed = line.trim()
      if (!trimmed.startsWith('data:')) continue
      const data = trimmed.slice(5).trim()
      if (data === '[DONE]') return true
      try {
        const json = JSON.parse(data) as {
          choices?: { delta?: { content?: string } }[]
        }
        const piece = json.choices?.[0]?.delta?.content
        if (piece) yield piece
      } catch {
        /* ignore partial JSON */
      }
    }
  }

  return true
}
