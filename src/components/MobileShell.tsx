import type { ReactNode } from 'react'

export function MobileShell({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div
      className={`mx-auto flex min-h-dvh w-full max-w-[390px] flex-col bg-echo-page text-echo-ink ${className}`}
    >
      {children}
    </div>
  )
}
