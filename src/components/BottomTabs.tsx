import { NavLink } from 'react-router-dom'
import { ICON_UI } from './icons/constants'

function HomeIcon({ active }: { active: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={`${ICON_UI} ${active ? 'text-[#6D28D9]' : 'text-[#94A3B8]'}`}
      aria-hidden
    >
      <path
        d="M4 10.5 12 4l8 6.5V20a1 1 0 01-1 1h-5v-6H10v6H5a1 1 0 01-1-1v-9.5z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function DiaryIcon({ active }: { active: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={`${ICON_UI} ${active ? 'text-[#6D28D9]' : 'text-[#94A3B8]'}`}
      aria-hidden
    >
      <path
        d="M8 4h8a2 2 0 012 2v14l-4-2-4 2-4-2-4 2V6a2 2 0 012-2z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M9 9h6M9 13h4"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  )
}

const tabBase =
  'flex w-[154px] shrink-0 flex-col items-center justify-center gap-0 rounded-2xl px-5 py-2 transition-colors'

export function BottomTabs() {
  return (
    <div
      className="fixed bottom-0 left-1/2 z-50 w-full max-w-[390px] -translate-x-1/2 pb-[env(safe-area-inset-bottom)]"
      role="navigation"
      aria-label="主导航"
    >
      <nav
        className="flex items-center justify-center gap-[25.5px] rounded-t-[32px] bg-white/80 px-[28.75px] pb-6 pt-3 shadow-[0_-4px_24px_rgba(0,0,0,0.04)] backdrop-blur-[16px] [-webkit-backdrop-filter:blur(16px)]"
      >
        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            `${tabBase} ${isActive ? 'bg-[#EDE9FE]' : 'bg-transparent'}`
          }
        >
          {({ isActive }) => (
            <>
              <HomeIcon active={isActive} />
              <span
                className={`mt-0.5 text-[11px] font-medium leading-[1.5] tracking-[0.025em] ${
                  isActive ? 'text-[#6D28D9]' : 'text-[#94A3B8]'
                }`}
              >
                首页
              </span>
            </>
          )}
        </NavLink>
        <NavLink
          to="/diary"
          className={({ isActive }) =>
            `${tabBase} ${isActive ? 'bg-[#EDE9FE]' : 'bg-transparent'}`
          }
        >
          {({ isActive }) => (
            <>
              <DiaryIcon active={isActive} />
              <span
                className={`mt-0.5 text-[11px] font-medium leading-[1.5] tracking-[0.025em] ${
                  isActive ? 'text-[#6D28D9]' : 'text-[#94A3B8]'
                }`}
              >
                日记
              </span>
            </>
          )}
        </NavLink>
      </nav>
    </div>
  )
}
