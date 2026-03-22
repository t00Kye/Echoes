import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Card } from '../components/Card'
import { EmotionEmoji } from '../components/EmotionEmoji'
import { ICON_EMOTION_LG } from '../components/icons/constants'
import { loadProfile, loadRecords } from '../lib/storage'
import type { EchoRecord } from '../types'

function startOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1)
}

function daysInMonth(d: Date): number {
  return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
}

function sameDate(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

function recordsOnDay(records: EchoRecord[], day: Date): EchoRecord[] {
  return records.filter((r) => sameDate(new Date(r.createdAt), day))
}

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六']

export function CalendarPage() {
  const navigate = useNavigate()
  const profile = loadProfile()
  const [cursor, setCursor] = useState(() => startOfMonth(new Date()))
  const [selected, setSelected] = useState<Date | null>(() => {
    const t = new Date()
    return new Date(t.getFullYear(), t.getMonth(), t.getDate())
  })

  const [records] = useState(() => loadRecords())

  const year = cursor.getFullYear()
  const month = cursor.getMonth()
  const firstDow = new Date(year, month, 1).getDay()
  const dim = daysInMonth(cursor)

  const cells: { date: Date | null; inMonth: boolean }[] = []
  for (let i = 0; i < firstDow; i++) cells.push({ date: null, inMonth: false })
  for (let d = 1; d <= dim; d++) {
    cells.push({ date: new Date(year, month, d), inMonth: true })
  }
  while (cells.length % 7 !== 0) cells.push({ date: null, inMonth: false })

  const dayRecords = selected ? recordsOnDay(records, selected) : []
  const primary = dayRecords[0]

  const goMonth = (delta: number) => {
    setCursor(new Date(year, month + delta, 1))
  }

  return (
    <div className="flex min-h-dvh flex-col bg-echo-page">
      <header className="flex items-center justify-between px-4 py-3">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="text-lg text-gray-600"
          aria-label="返回"
        >
          ←
        </button>
        <h1 className="text-base font-semibold text-gray-900">Select Date</h1>
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-violet-400 to-echo-primary text-sm font-medium text-white">
          {profile.displayName.slice(0, 1)}
        </div>
      </header>

      <div className="px-4">
        <div className="flex items-center justify-between rounded-2xl bg-white px-4 py-3 shadow-sm ring-1 ring-violet-100">
          <button
            type="button"
            className="text-echo-primary"
            onClick={() => goMonth(-1)}
            aria-label="上月"
          >
            ‹
          </button>
          <span className="text-sm font-semibold text-gray-900">
            {year} 年 {month + 1} 月
          </span>
          <button
            type="button"
            className="text-echo-primary"
            onClick={() => goMonth(1)}
            aria-label="下月"
          >
            ›
          </button>
        </div>

        <div className="mt-4 grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-gray-400">
          {WEEKDAYS.map((w) => (
            <div key={w}>{w}</div>
          ))}
        </div>

        <div className="mt-2 grid grid-cols-7 gap-1">
          {cells.map((c, i) => {
            if (!c.date) {
              return <div key={`e-${i}`} className="aspect-square" />
            }
            const has = recordsOnDay(records, c.date).length > 0
            const isSel = selected && sameDate(c.date, selected)
            return (
              <button
                key={c.date.toISOString()}
                type="button"
                onClick={() => setSelected(c.date)}
                className={`relative flex aspect-square flex-col items-center justify-center rounded-full text-sm ${
                  isSel
                    ? 'bg-echo-primary font-semibold text-white shadow-md'
                    : 'text-gray-800 hover:bg-white/80'
                }`}
              >
                {c.date.getDate()}
                {has && (
                  <span
                    className={`absolute bottom-1 h-1 w-1 rounded-full ${
                      isSel ? 'bg-white' : 'bg-echo-primary'
                    }`}
                  />
                )}
              </button>
            )
          })}
        </div>

        {selected && (
          <Card className="mt-6">
            <p className="text-sm font-semibold text-gray-900">
              {selected.getMonth() + 1}月{selected.getDate()}日 星期
              {WEEKDAYS[selected.getDay()]}
            </p>

            {primary ? (
              <>
                <div className="mt-4 flex justify-center">
                  <EmotionEmoji emotion={primary.emotion} className={ICON_EMOTION_LG} />
                </div>
                <p className="mt-2 inline-block rounded-full bg-echo-soft px-3 py-1 text-xs font-medium text-echo-primary">
                  {primary.emotion}
                </p>
                <p className="mt-4 text-sm leading-relaxed text-gray-600">
                  {(primary.diary || primary.voiceText || '（无文字）').slice(0, 500)}
                </p>
                <div className="mt-4 flex flex-wrap gap-2 text-xs text-gray-500">
                  <span>日记 {dayRecords.length} 条</span>
                  <span>
                    ·{' '}
                    {new Date(primary.createdAt).toLocaleTimeString('zh-CN', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                  <span>· 强度波形</span>
                </div>
                <div className="mt-2 flex h-8 items-end gap-1">
                  {dayRecords.slice(0, 8).map((r) => (
                    <span
                      key={r.id}
                      className="w-2 rounded-t bg-echo-primary/70"
                      style={{ height: `${Math.max(20, r.intensity * 8)}%` }}
                      title={`${r.intensity}`}
                    />
                  ))}
                </div>
                <Link
                  to="/diary"
                  className="mt-4 block w-full rounded-xl bg-echo-primary py-2.5 text-center text-sm font-semibold text-white"
                >
                  查看日记 ↗
                </Link>
              </>
            ) : (
              <p className="mt-6 text-center text-sm text-gray-500">这一天还没有记录</p>
            )}

            <div className="mt-4 flex gap-2">
              <button
                type="button"
                className="flex-1 rounded-xl border border-violet-200 py-2.5 text-sm font-medium text-gray-600"
                onClick={() => setSelected(null)}
              >
                取消
              </button>
              <button
                type="button"
                className="flex-1 rounded-xl bg-echo-soft py-2.5 text-sm font-semibold text-echo-primary"
                onClick={() => navigate('/entry')}
              >
                确认
              </button>
            </div>
          </Card>
        )}
      </div>
    </div>
  )
}
