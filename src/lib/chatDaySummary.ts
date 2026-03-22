import { summarizeChatDayTranscript } from '../api/echoChat'

const TRANSCRIPT_KEY = 'echoes_chat_daily_transcripts_v1'
const SUMMARY_KEY = 'echoes_chat_daily_summaries_v1'

export type DayChatEntry = { user: string; assistant: string }

export type DayChatSummary = {
  summary: string
  updatedAt: string
  entryCount: number
}

export function localDateKey(d = new Date()): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function loadTranscriptMap(): Record<string, DayChatEntry[]> {
  try {
    const raw = localStorage.getItem(TRANSCRIPT_KEY)
    if (!raw) return {}
    const p = JSON.parse(raw) as unknown
    if (!p || typeof p !== 'object') return {}
    const out: Record<string, DayChatEntry[]> = {}
    for (const [k, v] of Object.entries(p as Record<string, unknown>)) {
      if (!Array.isArray(v)) continue
      const entries: DayChatEntry[] = []
      for (const item of v) {
        if (!item || typeof item !== 'object') continue
        const o = item as Record<string, unknown>
        if (typeof o.user !== 'string' || typeof o.assistant !== 'string') continue
        entries.push({ user: o.user, assistant: o.assistant })
      }
      out[k] = entries
    }
    return out
  } catch {
    return {}
  }
}

function saveTranscriptMap(m: Record<string, DayChatEntry[]>) {
  localStorage.setItem(TRANSCRIPT_KEY, JSON.stringify(m))
}

export function getDayChatEntries(dateKey: string): DayChatEntry[] {
  return loadTranscriptMap()[dateKey] ?? []
}

export function appendDayChatEntry(
  dateKey: string,
  user: string,
  assistant: string,
): void {
  const all = loadTranscriptMap()
  const list = all[dateKey] ?? []
  list.push({ user, assistant })
  all[dateKey] = list
  saveTranscriptMap(all)
}

export function entriesToTranscript(entries: DayChatEntry[]): string {
  return entries
    .map((e, i) => `--- 第${i + 1}轮 ---\n用户：${e.user}\nEcho：${e.assistant}`)
    .join('\n\n')
}

function loadSummaryMap(): Record<string, DayChatSummary> {
  try {
    const raw = localStorage.getItem(SUMMARY_KEY)
    if (!raw) return {}
    const p = JSON.parse(raw) as unknown
    if (!p || typeof p !== 'object') return {}
    const out: Record<string, DayChatSummary> = {}
    for (const [k, v] of Object.entries(p as Record<string, unknown>)) {
      if (!v || typeof v !== 'object') continue
      const o = v as Record<string, unknown>
      if (
        typeof o.summary !== 'string' ||
        typeof o.updatedAt !== 'string' ||
        typeof o.entryCount !== 'number'
      ) {
        continue
      }
      out[k] = {
        summary: o.summary,
        updatedAt: o.updatedAt,
        entryCount: o.entryCount,
      }
    }
    return out
  } catch {
    return {}
  }
}

function saveSummaryMap(m: Record<string, DayChatSummary>) {
  localStorage.setItem(SUMMARY_KEY, JSON.stringify(m))
}

export function getDayChatSummary(dateKey: string): DayChatSummary | null {
  return loadSummaryMap()[dateKey] ?? null
}

export function saveDayChatSummary(
  dateKey: string,
  summary: string,
  entryCount: number,
): void {
  const all = loadSummaryMap()
  all[dateKey] = {
    summary,
    updatedAt: new Date().toISOString(),
    entryCount,
  }
  saveSummaryMap(all)
}

export function dayChatSummaryNeedsRefresh(dateKey: string): boolean {
  const entries = getDayChatEntries(dateKey)
  if (entries.length === 0) return false
  const s = getDayChatSummary(dateKey)
  if (!s) return true
  return entries.length > s.entryCount
}

export function localFallbackChatBlurb(dateKey: string): string {
  const n = getDayChatEntries(dateKey).length
  if (n === 0) return ''
  return `今天与 Echo 聊了 ${n} 轮。完整总结会在对话结束后自动生成（需已配置聊天 API）。`
}

/** 若当日有新对话轮次，则请求模型生成总结并写入本地 */
export async function refreshDayChatSummaryIfNeeded(dateKey: string): Promise<void> {
  const entries = getDayChatEntries(dateKey)
  if (entries.length === 0) return
  const s = getDayChatSummary(dateKey)
  if (s && entries.length <= s.entryCount) return

  const transcript = entriesToTranscript(entries)
  const result = await summarizeChatDayTranscript(transcript)
  if (result.ok) {
    const text = result.content.trim()
    if (text) saveDayChatSummary(dateKey, text, entries.length)
  }
}

export const CHAT_SUMMARY_UPDATED_EVENT = 'echoes-chat-summary-updated'

export function notifyChatSummaryUpdated() {
  window.dispatchEvent(new CustomEvent(CHAT_SUMMARY_UPDATED_EVENT))
}
