import { useCallback, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { EmotionEmoji } from '../components/EmotionEmoji'
import { ImageAddIcon, MicIcon } from '../components/icons/MoodMediaIcons'
import { fileToStoredImageDataUrl } from '../lib/imageCompress'
import { addRecord } from '../lib/storage'
import type { EchoRecord } from '../types'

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

const EMOTIONS = ['开心', '平静', '低落', '愤怒'] as const

const DEFAULT_TAGS = ['工作', '人际关系', '健康', '个人成长'] as const

function getSpeechRecognition(): SpeechRecognitionConstructor | null {
  return window.SpeechRecognition ?? window.webkitSpeechRecognition ?? null
}

function randomId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

export function MoodEntry() {
  const navigate = useNavigate()
  const [intensity, setIntensity] = useState(5)
  const [selectedEmotions, setSelectedEmotions] = useState<Set<string>>(
    () => new Set(['平静']),
  )
  const [diary, setDiary] = useState('')
  const [voiceText, setVoiceText] = useState('')
  const [images, setImages] = useState<string[]>([])
  const [tags, setTags] = useState<Set<string>>(
    () => new Set([...DEFAULT_TAGS].slice(0, 0)),
  )
  const [customTagOpen, setCustomTagOpen] = useState(false)
  const [customTagInput, setCustomTagInput] = useState('')
  const [listening, setListening] = useState(false)
  const [imageBusy, setImageBusy] = useState(false)
  const recRef = useRef<SpeechRecognition | null>(null)

  const speechSupported = useMemo(() => Boolean(getSpeechRecognition()), [])

  const toggleEmotion = (id: string) => {
    setSelectedEmotions((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleTag = (id: string) => {
    setTags((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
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
        dataUrl = await fileToStoredImageDataUrl(file)
      } catch {
        dataUrl = await readFileAsDataUrl(file)
      }
      setImages((imgs) => [...imgs, dataUrl])
    } catch {
      alert('图片读取失败，请换一张或稍后再试')
    } finally {
      setImageBusy(false)
      e.target.value = ''
    }
  }

  const removeImage = (idx: number) => {
    setImages((imgs) => imgs.filter((_, i) => i !== idx))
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
      setVoiceText((v) => (v ? `${v} ${text}`.trim() : text))
      setDiary((d) => (d ? `${d} ${text}`.trim() : text))
    }
    rec.onerror = () => stopListening()
    rec.onend = () => stopListening()
    recRef.current = rec
    setListening(true)
    rec.start()
  }

  const addCustomTag = () => {
    const t = customTagInput.trim()
    if (!t) return
    setTags((prev) => new Set(prev).add(t))
    setCustomTagInput('')
    setCustomTagOpen(false)
  }

  const submit = () => {
    const emotions = Array.from(selectedEmotions)
    if (emotions.length === 0) {
      alert('请至少选择一种情绪')
      return
    }
    const record: EchoRecord = {
      id: randomId(),
      emotion: emotions.join('、'),
      intensity,
      diary,
      voiceText,
      images: [...images],
      tags: Array.from(tags),
      createdAt: new Date().toISOString(),
    }
    const err = addRecord(record)
    if (err) {
      alert(
        '保存失败（多为浏览器存储空间不足）。可尝试删除旧记录、减少图片数量或缩小图片后再试。',
      )
      return
    }
    navigate('/diary')
  }

  return (
    <div className="flex min-h-dvh flex-col bg-echo-page">
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-violet-100 bg-echo-page/95 px-4 py-3 backdrop-blur">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="text-lg text-gray-500"
          aria-label="关闭"
        >
          ✕
        </button>
        <h1 className="text-base font-semibold text-gray-900">记录情绪</h1>
        <span className="w-8" />
      </header>

      <div className="flex flex-1 flex-col gap-6 px-4 pb-28 pt-6">
        <section>
          <div className="flex items-end justify-between">
            <span className="text-sm text-gray-500">平静</span>
            <span className="text-4xl font-bold text-echo-primary">{intensity}</span>
            <span className="text-sm text-gray-500">强烈</span>
          </div>
          <input
            type="range"
            min={1}
            max={10}
            value={intensity}
            onChange={(e) => setIntensity(Number(e.target.value))}
            className="mt-4 h-2 w-full cursor-pointer appearance-none rounded-full bg-gradient-to-r from-violet-200 via-echo-primary to-purple-700 accent-echo-primary"
          />
        </section>

        <section>
          <p className="mb-3 text-sm font-medium text-gray-700">情绪（可多选）</p>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {EMOTIONS.map((id) => {
              const on = selectedEmotions.has(id)
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => toggleEmotion(id)}
                  className={`flex shrink-0 items-center gap-2 rounded-2xl border-2 px-4 py-3 text-left text-sm font-medium transition ${
                    on
                      ? 'border-echo-primary bg-echo-soft text-echo-primary'
                      : 'border-transparent bg-white text-gray-700 shadow-sm ring-1 ring-violet-100'
                  }`}
                >
                  <EmotionEmoji emotion={id} />
                  {id}
                </button>
              )
            })}
          </div>
        </section>

        <section>
          <p className="mb-2 text-sm font-medium text-gray-700">此刻的想法</p>
          <textarea
            value={diary}
            onChange={(e) => setDiary(e.target.value)}
            placeholder="记录下此刻的想法..."
            rows={5}
            className="w-full resize-none rounded-2xl border border-violet-100 bg-white p-4 text-sm text-gray-800 shadow-sm outline-none ring-echo-primary/30 placeholder:text-gray-400 focus:ring-2"
          />

          <div className="mt-3 flex flex-wrap items-center gap-3">
            {speechSupported ? (
              <button
                type="button"
                onClick={() => (listening ? stopListening() : startListening())}
                className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium ${
                  listening
                    ? 'bg-echo-primary text-white'
                    : 'bg-white text-gray-700 shadow-sm ring-1 ring-violet-100'
                }`}
              >
                <MicIcon />
                {listening ? '停止' : '语音输入'}
              </button>
            ) : (
              <p className="text-xs text-amber-700">当前浏览器不支持语音输入</p>
            )}
            <label
              className={`flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm ring-1 ring-violet-100 ${
                imageBusy ? 'pointer-events-none opacity-60' : 'cursor-pointer'
              }`}
            >
              <ImageAddIcon />
              {imageBusy ? '处理中…' : '图片'}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                disabled={imageBusy}
                onChange={onPickImage}
              />
            </label>
          </div>

          {listening && (
            <div className="mt-3 flex items-center gap-2 text-xs text-echo-primary">
              <span className="flex gap-0.5">
                {[0, 1, 2, 3, 4].map((i) => (
                  <span
                    key={i}
                    className="inline-block h-4 w-1 animate-bounce rounded-full bg-echo-primary"
                    style={{ animationDelay: `${i * 100}ms` }}
                  />
                ))}
              </span>
              正在聆听…
            </div>
          )}

          {images.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {images.map((src, i) => (
                <div key={i} className="relative h-20 w-20 overflow-hidden rounded-xl">
                  <img src={src} alt="" className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removeImage(i)}
                    className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/50 text-xs text-white"
                    aria-label="删除图片"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section>
          <p className="mb-3 text-sm font-medium text-gray-700">标签</p>
          <div className="flex flex-wrap gap-2">
            {DEFAULT_TAGS.map((t) => {
              const on = tags.has(t)
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => toggleTag(t)}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium ${
                    on
                      ? 'bg-echo-primary text-white'
                      : 'bg-white text-gray-600 ring-1 ring-violet-100'
                  }`}
                >
                  {t}
                </button>
              )
            })}
            <button
              type="button"
              onClick={() => setCustomTagOpen(true)}
              className="rounded-full bg-echo-soft px-3 py-1.5 text-xs font-semibold text-echo-primary"
            >
              + 添加标签
            </button>
          </div>
        </section>
      </div>

      <div className="fixed bottom-0 left-0 right-0 z-20 border-t border-violet-100 bg-echo-page/95 p-4 backdrop-blur">
        <div className="mx-auto w-full max-w-[390px]">
          <button
            type="button"
            onClick={submit}
            disabled={imageBusy}
            className="w-full rounded-2xl bg-echo-primary py-4 text-base font-semibold text-white shadow-lg shadow-violet-300/50 disabled:opacity-50"
          >
            录入情绪
          </button>
        </div>
      </div>

      {customTagOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-4 shadow-xl">
            <p className="text-sm font-semibold text-gray-900">自定义标签</p>
            <input
              value={customTagInput}
              onChange={(e) => setCustomTagInput(e.target.value)}
              placeholder="输入标签名称"
              className="mt-3 w-full rounded-xl border border-violet-100 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-echo-primary/30"
            />
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => setCustomTagOpen(false)}
                className="flex-1 rounded-xl bg-gray-100 py-2 text-sm font-medium text-gray-700"
              >
                取消
              </button>
              <button
                type="button"
                onClick={addCustomTag}
                className="flex-1 rounded-xl bg-echo-primary py-2 text-sm font-medium text-white"
              >
                添加
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
