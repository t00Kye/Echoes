import type { EchoRecord } from '../types'

function sameDay(iso: string, day: Date): boolean {
  const d = new Date(iso)
  return (
    d.getFullYear() === day.getFullYear() &&
    d.getMonth() === day.getMonth() &&
    d.getDate() === day.getDate()
  )
}

export function getTodayRecords(records: EchoRecord[], day = new Date()): EchoRecord[] {
  return records.filter((r) => sameDay(r.createdAt, day))
}

export function buildLocalInsight(records: EchoRecord[]): string {
  const today = getTodayRecords(records)
  if (today.length === 0) {
    return '今天还没有记录。随手记下一刻心情，Echo 会陪你一起看见变化。'
  }
  const avg =
    today.reduce((s, r) => s + r.intensity, 0) / Math.max(today.length, 1)
  const dominant = today.reduce(
    (best, r) => {
      const c = today.filter((x) => x.emotion === r.emotion).length
      return c > best.count ? { emotion: r.emotion, count: c } : best
    },
    { emotion: today[0].emotion, count: 0 },
  )
  return `今天你记录了 ${today.length} 次，整体强度约 ${avg.toFixed(1)}/10。「${dominant.emotion}」出现较多。记得给自己一点喘息，情绪没有对错。`
}

export function chartDataForDay(records: EchoRecord[], day = new Date()) {
  const today = getTodayRecords(records, day)
  return [...today]
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
    .map((r, i) => ({
      name: `${i + 1}`,
      intensity: r.intensity,
      time: new Date(r.createdAt).toLocaleTimeString('zh-CN', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    }))
}
