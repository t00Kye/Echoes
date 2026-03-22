import { Link, useNavigate } from 'react-router-dom'
import { isEchoConfigured } from '../api/echoChat'
import { EmotionEmoji } from '../components/EmotionEmoji'
import { ICON_EMOTION_SM, ICON_UI } from '../components/icons/constants'
import { Waveform } from '../components/Waveform'
import { getTodayRecords } from '../lib/insights'
import { pickDailyQuote } from '../lib/quotes'
import { loadProfile, loadRecords } from '../lib/storage'

function greetingLabel(): string {
  const h = new Date().getHours()
  if (h < 12) return '早上好'
  if (h < 18) return '下午好'
  return '晚上好'
}

function moodFromRecords(): { label: string } {
  const today = getTodayRecords(loadRecords())
  if (today.length === 0) return { label: '平静' }
  const sorted = [...today].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  )
  const last = sorted[0]
  const parts = last.emotion.split(/[,，]/).map((s) => s.trim()).filter(Boolean)
  const name = parts[0] ?? last.emotion
  return { label: name }
}

export function Home() {
  const navigate = useNavigate()
  const profile = loadProfile()
  const quote = pickDailyQuote()
  const mood = moodFromRecords()
  const echoOk = isEchoConfigured()

  const echoLine = echoOk ? 'AI Echo 正在聆听…' : 'AI Echo · 配置 API 后在线聆听'

  return (
    <div className="relative flex min-h-full flex-1 flex-col">
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden"
        aria-hidden
      >
        <div
          className="absolute -left-24 -top-24 h-80 w-80 rounded-full opacity-90 blur-[80px]"
          style={{
            background:
              'radial-gradient(circle, rgba(202,182,255,1) 0%, rgba(202,182,255,0) 55%)',
          }}
        />
        <div
          className="absolute -right-20 top-0 h-72 w-72 rounded-full opacity-80 blur-[80px]"
          style={{
            background:
              'radial-gradient(circle, rgba(196,181,253,1) 0%, rgba(196,181,253,0) 55%)',
          }}
        />
        <div
          className="absolute -bottom-32 left-1/4 h-80 w-80 rounded-full opacity-70 blur-[80px]"
          style={{
            background:
              'radial-gradient(circle, rgba(109,35,249,0.45) 0%, rgba(109,35,249,0) 55%)',
          }}
        />
      </div>

      <div className="relative z-10 flex flex-1 flex-col gap-12 px-8 pb-6 pt-[max(1rem,env(safe-area-inset-top))]">
        <section className="flex flex-col gap-2">
          <p className="text-sm font-medium tracking-wide text-echo-muted">
            {greetingLabel()}
          </p>
          <div className="font-display">
            <h1 className="text-4xl font-extrabold leading-[1.1] tracking-tight text-echo-ink">
              Hi, {profile.displayName}.
            </h1>
            <p className="mt-1 text-4xl font-extrabold leading-[1.1] tracking-tight text-echo-ink">
              今天心情怎么样？
            </p>
          </div>
        </section>

        <section className="relative mx-auto flex h-[326px] w-full max-w-[326px] items-center justify-center">
          <div
            className="absolute h-64 w-64 rounded-full opacity-90"
            style={{
              background: '#BDA6FF',
              filter: 'blur(40px)',
            }}
          />
          <div
            className="relative flex h-48 w-48 flex-col items-center justify-center rounded-full text-center shadow-[0_0_80px_rgba(109,35,249,0.3)]"
            style={{
              background:
                'linear-gradient(45deg, #6d23f9 0%, #8b5cf6 50%, #f6a893 100%)',
            }}
          >
            <p className="text-[0.7rem] font-bold uppercase tracking-[0.2em] text-echo-orb-text/95">
              当前趋势
            </p>
            <p className="mt-2 flex items-center justify-center gap-2 font-display text-3xl font-extrabold leading-tight text-echo-orb-text">
              <EmotionEmoji
                emotion={mood.label}
                className={`${ICON_EMOTION_SM} drop-shadow-sm`}
              />
              <span>{mood.label}</span>
            </p>
          </div>
          <div
            className="pointer-events-none absolute right-6 top-10 h-12 w-12 rounded-full opacity-40 backdrop-blur-md"
            style={{ background: 'rgba(196, 181, 253, 0.45)' }}
          />
          <div
            className="pointer-events-none absolute bottom-12 left-4 h-8 w-8 rounded-full opacity-50 backdrop-blur-md"
            style={{ background: 'rgba(246, 168, 147, 0.35)' }}
          />
        </section>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => navigate('/chat')}
            className="inline-flex max-w-full items-center gap-3 rounded-full bg-echo-surface py-3 pl-6 pr-5 transition active:scale-[0.99]"
          >
            <span
              className="h-3 w-3 shrink-0 rounded-full bg-echo-primary"
              aria-hidden
            />
            <span className="font-display text-sm font-semibold text-echo-muted">
              {echoLine}
            </span>
            <Waveform active />
          </button>
        </div>

        <Link
          to="/entry"
          className="relative flex items-center justify-between gap-6 overflow-hidden rounded-[40px] bg-white px-8 py-8 shadow-[0_24px_48px_-12px_rgba(0,0,0,0.05)] transition active:scale-[0.99]"
        >
          <div className="min-w-0 flex-1">
            <p className="font-display text-2xl font-bold text-echo-ink">
              记录这一刻
            </p>
            <p className="mt-1 text-base text-echo-muted">情绪记录</p>
          </div>
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-echo-primary text-white shadow-lg shadow-violet-500/25">
            <svg className={ICON_UI} viewBox="0 0 24 24" fill="none" aria-hidden>
              <path
                d="M5 12h14M13 6l6 6-6 6"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </Link>

        <section
          className="relative flex flex-col gap-6 overflow-hidden rounded-[40px] border border-white/20 pt-[31.25px] px-8 pb-8"
          style={{
            background: 'rgba(255, 255, 255, 0.4)',
            backdropFilter: 'blur(24px)',
            WebkitBackdropFilter: 'blur(24px)',
          }}
          aria-labelledby="daily-quote-label"
        >
          <span
            className="pointer-events-none absolute left-[6px] top-[17px] block h-16 w-[92px] select-none font-display text-[5.5rem] font-extrabold leading-none text-[#6D23F9] [opacity:0.1]"
            aria-hidden
          >
            &ldquo;
          </span>
          <p className="relative z-[1] whitespace-pre-line text-[20px] font-medium leading-[1.625] text-[#5D5F66]">
            「{quote}」
          </p>
          <div className="relative z-[1] flex items-center gap-2">
            <div
              className="h-px w-8 shrink-0 bg-[#B1B1BA]"
              aria-hidden
            />
            <span
              id="daily-quote-label"
              className="text-sm font-bold uppercase tracking-[-0.05em] text-[#313239] opacity-60"
            >
              每日灵感
            </span>
          </div>
        </section>

        <div className="grid grid-cols-2 gap-4">
          <div
            className="flex flex-col gap-4 rounded-[32px] p-6"
            style={{ background: 'rgba(196, 181, 253, 0.35)' }}
          >
            <EmotionEmoji emotion="平静" aria-hidden />
            <div>
              <p className="text-base font-bold text-echo-ink">正念</p>
              <p className="mt-1 text-xs leading-snug text-echo-ink/70">
                15分钟练习
              </p>
            </div>
            <button
              type="button"
              className="mt-auto w-full rounded-2xl bg-echo-primary py-2.5 text-xs font-semibold text-white shadow-sm"
            >
              即将推出
            </button>
          </div>
          <div
            className="flex flex-col gap-4 rounded-[32px] p-6"
            style={{ background: 'rgba(246, 168, 147, 0.3)' }}
          >
            <span className="text-2xl" aria-hidden>
              📊
            </span>
            <div>
              <p className="text-base font-bold text-echo-ink">洞察</p>
              <p className="mt-1 text-xs leading-snug text-echo-ink/70">周报</p>
            </div>
            <button
              type="button"
              className="mt-auto w-full rounded-2xl bg-[#8c4f3e]/90 py-2.5 text-xs font-semibold text-white shadow-sm"
            >
              即将推出
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
