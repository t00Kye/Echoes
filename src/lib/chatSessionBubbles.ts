import type { ChatBubble } from '../api/echoChat'

const STORAGE_KEY = 'echoes_chat_ui_bubbles_v1'

function parseBubble(x: unknown): ChatBubble | null {
  if (!x || typeof x !== 'object') return null
  const o = x as Record<string, unknown>
  if (o.role === 'assistant' && typeof o.text === 'string') {
    return { role: 'assistant', text: o.text }
  }
  if (o.role === 'user' && typeof o.text === 'string') {
    const images = Array.isArray(o.images)
      ? o.images.filter((u): u is string => typeof u === 'string')
      : undefined
    return { role: 'user', text: o.text, images: images?.length ? images : undefined }
  }
  return null
}

function loadMap(): Record<string, ChatBubble[]> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    const p = JSON.parse(raw) as unknown
    if (!p || typeof p !== 'object') return {}
    const out: Record<string, ChatBubble[]> = {}
    for (const [k, v] of Object.entries(p as Record<string, unknown>)) {
      if (!Array.isArray(v)) continue
      const list: ChatBubble[] = []
      for (const item of v) {
        const b = parseBubble(item)
        if (b) list.push(b)
      }
      out[k] = list
    }
    return out
  } catch {
    return {}
  }
}

function saveMap(m: Record<string, ChatBubble[]>) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(m))
}

export function loadChatBubblesForDate(dateKey: string): ChatBubble[] {
  return loadMap()[dateKey] ?? []
}

/** 持久化当日气泡；配额不足时去掉图片再试一次 */
export function persistChatBubblesForDate(dateKey: string, bubbles: ChatBubble[]): void {
  const map = loadMap()
  map[dateKey] = bubbles
  try {
    saveMap(map)
    return
  } catch {
    /* quota or other */
  }

  const stripped: ChatBubble[] = bubbles.map((b) =>
    b.role === 'user' && b.images?.length
      ? {
          role: 'user',
          text:
            b.text.trim() ||
            `（曾发送 ${b.images.length} 张图片，刷新后因存储空间已省略预览）`,
          images: undefined,
        }
      : b,
  )
  map[dateKey] = stripped
  try {
    saveMap(map)
  } catch {
    /* ignore */
  }
}
