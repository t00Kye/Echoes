import type { EchoRecord, UserProfile } from '../types'

const RECORDS_KEY = 'echoes_records'
const PROFILE_KEY = 'echoes_profile'

const defaultProfile: UserProfile = { displayName: '朋友' }

export function loadRecords(): EchoRecord[] {
  try {
    const raw = localStorage.getItem(RECORDS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.map(parseStoredRecord).filter((x): x is EchoRecord => x !== null)
  } catch {
    return []
  }
}

function parseStoredRecord(x: unknown): EchoRecord | null {
  if (!x || typeof x !== 'object') return null
  const r = x as Record<string, unknown>
  if (
    typeof r.id !== 'string' ||
    typeof r.emotion !== 'string' ||
    typeof r.createdAt !== 'string'
  ) {
    return null
  }
  const images = Array.isArray(r.images)
    ? r.images.filter((i): i is string => typeof i === 'string')
    : []
  const tags = Array.isArray(r.tags)
    ? r.tags.filter((t): t is string => typeof t === 'string')
    : []
  return {
    id: r.id,
    emotion: r.emotion,
    intensity: typeof r.intensity === 'number' ? r.intensity : 1,
    diary: typeof r.diary === 'string' ? r.diary : '',
    voiceText: typeof r.voiceText === 'string' ? r.voiceText : '',
    images,
    tags,
    createdAt: r.createdAt,
  }
}

export function saveRecords(records: EchoRecord[]): void {
  const payload = JSON.stringify(records)
  localStorage.setItem(RECORDS_KEY, payload)
}

/** 写入失败时返回错误信息（多为配额超限） */
export function trySaveRecords(records: EchoRecord[]): Error | null {
  try {
    saveRecords(records)
    return null
  } catch (e) {
    return e instanceof Error ? e : new Error(String(e))
  }
}

export function addRecord(record: EchoRecord): Error | null {
  const all = loadRecords()
  return trySaveRecords([record, ...all])
}

export function loadProfile(): UserProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY)
    if (!raw) return { ...defaultProfile }
    const p = JSON.parse(raw) as UserProfile
    if (p && typeof p.displayName === 'string' && p.displayName.trim())
      return { displayName: p.displayName.trim() }
  } catch {
    /* ignore */
  }
  return { ...defaultProfile }
}

export function saveProfile(profile: UserProfile): void {
  localStorage.setItem(PROFILE_KEY, JSON.stringify(profile))
}
