import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Card } from '../components/Card'
import { EmotionEmoji } from '../components/EmotionEmoji'
import { ICON_EMOTION_LG, ICON_EMOTION_SM } from '../components/icons/constants'
import { buildLocalInsight, chartDataForDay } from '../lib/insights'
import {
  CHAT_SUMMARY_UPDATED_EVENT,
  getDayChatEntries,
  getDayChatSummary,
  localDateKey,
  localFallbackChatBlurb,
} from '../lib/chatDaySummary'
import { loadRecords } from '../lib/storage'
import type { EchoRecord } from '../types'

function formatListDate(d: Date): string {
  return `${d.getMonth() + 1}月${d.getDate()}日`
}

function intensityBadge(n: number): string {
  if (n <= 3) return '轻'
  if (n <= 6) return '中'
  return '强'
}

function RecordRow({ r, onOpen }: { r: EchoRecord; onOpen: () => void }) {
  const t = new Date(r.createdAt)
  const time = t.toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
  })
  const focus = r.tags[0] ?? '日常'
  const summary = [r.diary, r.voiceText].filter(Boolean).join(' ').trim() || '（无文字）'

  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex w-full gap-3 border-b border-violet-50 py-4 text-left last:border-0"
    >
      <div className="w-14 shrink-0 text-xs text-gray-400">{time}</div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          {r.images[0] ? (
            <img
              src={r.images[0]}
              alt=""
              className={`${ICON_EMOTION_SM} rounded-lg object-cover ring-1 ring-violet-100`}
            />
          ) : (
            <EmotionEmoji emotion={r.emotion} />
          )}
          <span className="font-medium text-gray-900">{r.emotion}</span>
          <span className="rounded-full bg-echo-soft px-2 py-0.5 text-[10px] font-medium text-echo-primary">
            强度 {intensityBadge(r.intensity)}
          </span>
          <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] text-gray-600">
            {focus}
          </span>
        </div>
        <p className="mt-1 line-clamp-2 text-sm text-gray-500">{summary}</p>
      </div>
      <span className="shrink-0 text-gray-300" aria-hidden>
        ›
      </span>
    </button>
  )
}

function readChatSummaryBlock() {
  const dk = localDateKey()
  return {
    dk,
    summary: getDayChatSummary(dk),
    entryCount: getDayChatEntries(dk).length,
  }
}

export function Diary() {
  const location = useLocation()
  const [records, setRecords] = useState(() => loadRecords())
  const [detail, setDetail] = useState<EchoRecord | null>(null)
  const [chatDay, setChatDay] = useState(readChatSummaryBlock)
  const todayStr = useMemo(() => formatListDate(new Date()), [])
  const insight = useMemo(() => buildLocalInsight(records), [records])
  const chart = useMemo(() => chartDataForDay(records), [records])

  const reloadChatSummary = () => setChatDay(readChatSummaryBlock())

  useEffect(() => {
    reloadChatSummary()
  }, [location.pathname])

  useEffect(() => {
    const fn = () => reloadChatSummary()
    window.addEventListener(CHAT_SUMMARY_UPDATED_EVENT, fn)
    return () => window.removeEventListener(CHAT_SUMMARY_UPDATED_EVENT, fn)
  }, [])

  return (
    <div className="flex flex-1 flex-col gap-4 px-4 pb-4 pt-3">
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h1 className="text-xl font-bold text-gray-900">{todayStr}</h1>
          <Link
            to="/calendar"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-lg shadow-sm ring-1 ring-violet-100"
            aria-label="日历"
          >
            📅
          </Link>
        </div>
      </header>

      <Link
        to="/entry"
        className="block w-full rounded-2xl bg-gradient-to-r from-violet-500 to-echo-primary py-3.5 text-center text-sm font-semibold text-white shadow-lg shadow-violet-300/40"
      >
        + 记录新情绪
      </Link>

      <Card className="border-violet-100/80">
        <div className="flex items-start justify-between gap-2">
          <h2 className="text-sm font-semibold text-gray-900">今日与 Echo 的对话</h2>
          <Link
            to="/chat"
            className="shrink-0 text-xs font-medium text-echo-primary hover:underline"
          >
            去聊天
          </Link>
        </div>
        {chatDay.entryCount === 0 ? (
          <p className="mt-2 text-sm leading-relaxed text-gray-500">
            今天还没有和 Echo 聊天。心情想说的话，也可以先跟 Ta 聊聊。
          </p>
        ) : chatDay.summary ? (
          <>
            <p className="mt-2 text-sm leading-relaxed text-gray-700">
              {chatDay.summary.summary}
            </p>
            <p className="mt-2 text-[11px] text-gray-400">
              基于 {chatDay.entryCount} 轮对话 ·{' '}
              {new Date(chatDay.summary.updatedAt).toLocaleString('zh-CN', {
                month: 'numeric',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })}{' '}
              更新
            </p>
          </>
        ) : (
          <>
            <p className="mt-2 text-sm leading-relaxed text-gray-600">
              {localFallbackChatBlurb(chatDay.dk)}
            </p>
            <p className="mt-2 text-xs text-gray-400">
              总结会在对话结束后自动生成；请保持已配置与聊天相同的 API。
            </p>
          </>
        )}
      </Card>

      <Card id="timeline" className="p-0 px-4 scroll-mt-4">
        {records.length === 0 ? (
          <p className="py-10 text-center text-sm text-gray-500">
            还没有记录，点上方按钮开始吧。
          </p>
        ) : (
          records.map((r) => (
            <RecordRow key={r.id} r={r} onOpen={() => setDetail(r)} />
          ))
        )}
      </Card>

      <Card>
        <h2 className="text-sm font-semibold text-gray-900">今日共鸣</h2>
        <p className="mt-2 text-sm leading-relaxed text-gray-600">{insight}</p>
        <div className="mt-4 h-40 w-full">
          {chart.length === 0 ? (
            <p className="py-8 text-center text-xs text-gray-400">今日暂无波动数据</p>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chart} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                <XAxis dataKey="name" tick={{ fontSize: 10 }} stroke="#c4b5fd" />
                <YAxis domain={[0, 10]} tick={{ fontSize: 10 }} stroke="#c4b5fd" />
                <Tooltip
                  formatter={(v) => [`${v ?? ''}`, '强度']}
                  labelFormatter={(_, payload) =>
                    payload?.[0]?.payload &&
                    typeof (payload[0].payload as { time?: string }).time === 'string'
                      ? `时间 ${(payload[0].payload as { time: string }).time}`
                      : ''
                  }
                />
                <Bar dataKey="intensity" fill="#7c3aed" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
        <button
          type="button"
          className="mt-4 w-full rounded-xl bg-echo-soft py-2.5 text-sm font-semibold text-echo-primary"
          onClick={() => {
            setRecords(loadRecords())
            document.getElementById('timeline')?.scrollIntoView({ behavior: 'smooth' })
          }}
        >
          查看时间轴
        </button>
      </Card>

      {detail && (
        <div
          className="fixed inset-0 z-[60] flex items-end justify-center bg-black/40 p-4 sm:items-center"
          role="dialog"
          aria-modal
        >
          <Card className="max-h-[80vh] w-full max-w-[360px] overflow-y-auto">
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-lg font-bold text-gray-900">记录详情</h3>
              <button
                type="button"
                className="text-gray-400"
                onClick={() => setDetail(null)}
                aria-label="关闭"
              >
                ✕
              </button>
            </div>
            <p className="mt-2 text-xs text-gray-400">
              {new Date(detail.createdAt).toLocaleString('zh-CN')}
            </p>
            <div className="mt-3">
              <EmotionEmoji emotion={detail.emotion} className={ICON_EMOTION_LG} />
            </div>
            <p className="mt-1 font-medium text-gray-900">{detail.emotion}</p>
            <p className="mt-2 text-sm text-gray-600">
              {(detail.diary || detail.voiceText || '（无文字）').slice(0, 2000)}
            </p>
            {detail.images.length > 0 && (
              <div className="mt-3 grid grid-cols-3 gap-2">
                {detail.images.map((src, i) => (
                  <a
                    key={`${detail.id}-img-${i}`}
                    href={src}
                    target="_blank"
                    rel="noreferrer"
                    className="aspect-square overflow-hidden rounded-xl ring-1 ring-violet-100"
                  >
                    <img src={src} alt="" className="h-full w-full object-cover" />
                  </a>
                ))}
              </div>
            )}
            <p className="mt-3 text-xs text-gray-500">
              强度 {detail.intensity}/10 · 标签 {detail.tags.join('、') || '无'}
              {detail.images.length > 0
                ? ` · 图片 ${detail.images.length} 张`
                : ''}
            </p>
            <button
              type="button"
              className="mt-4 w-full rounded-xl bg-echo-primary py-2.5 text-sm font-semibold text-white"
              onClick={() => setDetail(null)}
            >
              关闭
            </button>
          </Card>
        </div>
      )}
    </div>
  )
}
