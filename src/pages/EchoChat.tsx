import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  bubblesToMessages,
  streamEchoChat,
  type ChatBubble,
} from '../api/echoChat'
import { SendPlaneIcon, SmileIcon } from '../components/icons/ChatInputIcons'
import { ICON_UI } from '../components/icons/constants'
import { ImageAddIcon, MicIcon } from '../components/icons/MoodMediaIcons'
import {
  appendDayChatEntry,
  localDateKey,
  notifyChatSummaryUpdated,
  refreshDayChatSummaryIfNeeded,
} from '../lib/chatDaySummary'
import {
  loadChatBubblesForDate,
  persistChatBubblesForDate,
} from '../lib/chatSessionBubbles'
import { fileToStoredImageDataUrl } from '../lib/imageCompress'

const QUICK_EMOJIS = ['😊', '🧘', '💜', '✨', '🙏', '❤️', '🌙', '☁️']

function getSpeechRecognition(): SpeechRecognitionConstructor | null {
  return window.SpeechRecognition ?? window.webkitSpeechRecognition ?? null
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const r = reader.result
      if (typeof r === 'string') resolve(r)
      else reject(new Error('read'))
    }
    reader.onerror = () => reject(reader.error ?? new Error('read'))
    reader.readAsDataURL(file)
  })
}

export function EchoChat() {
  const navigate = useNavigate()
  /** 进入页面时的日期，用于读写本地会话，避免跨日时误把旧对话存进新 key */
  const sessionDateKeyRef = useRef(localDateKey())
  const [bubbles, setBubbles] = useState<ChatBubble[]>(() =>
    loadChatBubblesForDate(sessionDateKeyRef.current),
  )
  const [input, setInput] = useState('')
  const [pendingImages, setPendingImages] = useState<string[]>([])
  const [streaming, setStreaming] = useState(false)
  const [listening, setListening] = useState(false)
  const [imageBusy, setImageBusy] = useState(false)
  const [emojiOpen, setEmojiOpen] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const recRef = useRef<SpeechRecognition | null>(null)
  const summaryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const bubblesRef = useRef(bubbles)
  bubblesRef.current = bubbles

  const scheduleDaySummaryRefresh = useCallback(() => {
    const dk = localDateKey()
    if (summaryTimerRef.current) clearTimeout(summaryTimerRef.current)
    summaryTimerRef.current = setTimeout(() => {
      summaryTimerRef.current = null
      void refreshDayChatSummaryIfNeeded(dk).then(() => notifyChatSummaryUpdated())
    }, 2200)
  }, [])

  useEffect(() => {
    return () => {
      if (summaryTimerRef.current) clearTimeout(summaryTimerRef.current)
      const dk = localDateKey()
      void refreshDayChatSummaryIfNeeded(dk).then(() => notifyChatSummaryUpdated())
    }
  }, [])

  useEffect(() => {
    const dk = sessionDateKeyRef.current
    const t = window.setTimeout(() => {
      persistChatBubblesForDate(dk, bubblesRef.current)
    }, 400)
    return () => window.clearTimeout(t)
  }, [bubbles])

  useEffect(() => {
    return () => {
      persistChatBubblesForDate(sessionDateKeyRef.current, bubblesRef.current)
    }
  }, [])

  const speechSupported = useMemo(() => Boolean(getSpeechRecognition()), [])

  const scrollDown = () => {
    requestAnimationFrame(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }))
  }

  const stopListening = useCallback(() => {
    try {
      recRef.current?.stop()
    } catch {
      /* ignore */
    }
    recRef.current = null
    setListening(false)
  }, [])

  const startListening = () => {
    const Ctor = getSpeechRecognition()
    if (!Ctor) return
    const rec = new Ctor()
    rec.lang = 'zh-CN'
    rec.continuous = false
    rec.interimResults = false
    rec.onresult = (ev) => {
      let text = ''
      for (let i = 0; i < ev.results.length; i++) {
        text += ev.results[i][0].transcript
      }
      setInput((d) => (d ? `${d} ${text}`.trim() : text))
    }
    rec.onerror = () => stopListening()
    rec.onend = () => stopListening()
    recRef.current = rec
    setListening(true)
    rec.start()
  }

  const onPickImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files?.length) return
    const file = files[0]
    if (!file.type.startsWith('image/')) return
    setImageBusy(true)
    try {
      let dataUrl: string
      try {
        dataUrl = await fileToStoredImageDataUrl(file, 768, 0.8)
      } catch {
        dataUrl = await readFileAsDataUrl(file)
      }
      setPendingImages((imgs) => [...imgs, dataUrl])
    } catch {
      /* ignore */
    } finally {
      setImageBusy(false)
      e.target.value = ''
    }
  }

  const removePendingImage = (idx: number) => {
    setPendingImages((imgs) => imgs.filter((_, i) => i !== idx))
  }

  const insertEmoji = (ch: string) => {
    setInput((v) => `${v}${ch}`)
    setEmojiOpen(false)
  }

  const send = useCallback(async () => {
    const text = input.trim()
    if ((!text && pendingImages.length === 0) || streaming) return

    const userMsg: ChatBubble = {
      role: 'user',
      text,
      images: pendingImages.length ? [...pendingImages] : undefined,
    }
    const apiHistory = bubblesToMessages([...bubbles, userMsg])

    setInput('')
    setPendingImages([])
    setEmojiOpen(false)
    setBubbles((prev) => [...prev, userMsg, { role: 'assistant', text: '' }])
    setStreaming(true)
    scrollDown()

    const userLine = [
      userMsg.text.trim(),
      userMsg.images?.length ? '（发送了图片）' : '',
    ]
      .filter(Boolean)
      .join(' ')
      .trim() || '（无文字）'

    let acc = ''
    try {
      const gen = streamEchoChat(apiHistory)
      for (;;) {
        const n = await gen.next()
        if (n.done) {
          const ok = n.value === true
          if (ok) {
            appendDayChatEntry(localDateKey(), userLine, acc.trim() || '（无回复）')
            scheduleDaySummaryRefresh()
          }
          break
        }
        acc += n.value
        setBubbles((prev) => {
          const copy = [...prev]
          const last = copy.length - 1
          if (copy[last]?.role === 'assistant') {
            copy[last] = { role: 'assistant', text: acc }
          }
          return copy
        })
        scrollDown()
      }
    } finally {
      setStreaming(false)
    }
  }, [input, pendingImages, bubbles, streaming, scheduleDaySummaryRefresh])

  const canSend =
    (input.trim().length > 0 || pendingImages.length > 0) && !streaming

  return (
    <div className="relative flex min-h-dvh flex-col bg-[#FAFAFA]">
      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-violet-100/80 bg-white/95 px-4 py-3 backdrop-blur-md">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-violet-200/80 bg-white text-echo-primary transition hover:bg-violet-50"
          aria-label="返回"
        >
          <svg className={ICON_UI} viewBox="0 0 24 24" fill="none" aria-hidden>
            <path
              d="M15 18l-6-6 6-6"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
        <div className="min-w-0 flex-1 text-center">
          <h1 className="font-display text-base font-bold text-echo-ink">Echo</h1>
          <p className="truncate text-xs text-echo-muted">
            {streaming ? '正在输入…' : '陪伴你的情绪助手'}
          </p>
        </div>
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-echo-soft text-echo-primary"
          aria-hidden
        >
          <span className="text-sm font-bold">E</span>
        </div>
      </header>

      <div className="flex flex-1 flex-col gap-3 overflow-y-auto px-4 py-4">
        {bubbles.length === 0 && (
          <div className="mx-auto max-w-sm rounded-2xl bg-white px-4 py-3 text-sm text-echo-muted shadow-sm ring-1 ring-violet-100/80">
            你好，我是 Echo。想说什么都可以，我会慢慢听。你也可以发图片或点麦克风说话。
          </div>
        )}

        {bubbles.map((b, i) => (
          <div
            key={i}
            className={`flex gap-2 ${b.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {b.role === 'assistant' && (
              <div
                className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-echo-soft text-xs font-bold text-echo-primary"
                aria-hidden
              >
                E
              </div>
            )}
            <div
              className={`max-w-[82%] ${
                b.role === 'user'
                  ? 'rounded-2xl rounded-br-md bg-echo-primary px-3 py-2.5 text-white shadow-md shadow-violet-200/40'
                  : 'rounded-2xl rounded-bl-md bg-white px-3 py-2.5 text-echo-ink shadow-sm ring-1 ring-violet-100/90'
              }`}
            >
              {b.role === 'user' && b.images && b.images.length > 0 && (
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {b.images.map((src, j) => (
                    <img
                      key={j}
                      src={src}
                      alt=""
                      className="max-h-32 max-w-[140px] rounded-xl object-cover ring-1 ring-white/30"
                    />
                  ))}
                </div>
              )}
              <p className="whitespace-pre-wrap text-sm leading-relaxed">
                {b.role === 'assistant'
                  ? b.text || (streaming && i === bubbles.length - 1 ? '…' : '')
                  : b.text || (b.images?.length ? '' : '')}
              </p>
            </div>
          </div>
        ))}
        <div ref={bottomRef} className="h-2 shrink-0" />
      </div>

      <div className="sticky bottom-0 z-20 border-t border-violet-100/80 bg-white/95 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur-md">
        {emojiOpen && (
          <div className="mb-2 flex flex-wrap gap-2 rounded-2xl bg-violet-50/90 p-3 ring-1 ring-violet-100">
            {QUICK_EMOJIS.map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => insertEmoji(ch)}
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-xl shadow-sm ring-1 ring-violet-100 transition active:scale-95"
              >
                {ch}
              </button>
            ))}
          </div>
        )}

        {pendingImages.length > 0 && (
          <div className="mb-2 flex gap-2 overflow-x-auto pb-1">
            {pendingImages.map((src, idx) => (
              <div key={idx} className="relative h-16 w-16 shrink-0">
                <img
                  src={src}
                  alt=""
                  className="h-full w-full rounded-xl object-cover ring-1 ring-violet-200"
                />
                <button
                  type="button"
                  onClick={() => removePendingImage(idx)}
                  className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-gray-800 text-[10px] text-white"
                  aria-label="移除图片"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="mx-auto flex w-full max-w-[390px] items-end gap-2">
          <div className="flex min-h-[48px] min-w-0 flex-1 items-center gap-1 rounded-full bg-[#F0F0F2] px-2 py-1.5 pl-3">
            {speechSupported ? (
              <button
                type="button"
                onClick={() => (listening ? stopListening() : startListening())}
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition ${
                  listening
                    ? 'bg-echo-primary text-white'
                    : 'text-gray-500 hover:bg-white/80'
                }`}
                aria-label={listening ? '停止语音' : '语音输入'}
              >
                <MicIcon className={ICON_UI} />
              </button>
            ) : null}

            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  void send()
                }
              }}
              placeholder="在这里输入…"
              rows={1}
              className="max-h-28 min-h-[36px] min-w-0 flex-1 resize-none bg-transparent py-2 text-sm text-echo-ink outline-none placeholder:text-gray-400"
            />

            <label
              className={`flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-gray-500 hover:bg-white/80 ${
                imageBusy ? 'pointer-events-none opacity-50' : ''
              }`}
            >
              <ImageAddIcon className={ICON_UI} />
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                disabled={imageBusy || streaming}
                onChange={onPickImage}
              />
            </label>

            <button
              type="button"
              onClick={() => setEmojiOpen((v) => !v)}
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-gray-500 hover:bg-white/80 ${
                emojiOpen ? 'bg-white text-echo-primary' : ''
              }`}
              aria-label="表情"
            >
              <SmileIcon className={ICON_UI} />
            </button>
          </div>

          <button
            type="button"
            disabled={!canSend}
            onClick={() => void send()}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-echo-primary text-white shadow-lg shadow-violet-300/40 transition disabled:opacity-40"
            aria-label="发送"
          >
            <SendPlaneIcon className="h-5 w-5 -translate-x-px translate-y-px" />
          </button>
        </div>

        {listening && (
          <p className="mt-1 text-center text-xs text-echo-primary">正在聆听…</p>
        )}
      </div>
    </div>
  )
}
