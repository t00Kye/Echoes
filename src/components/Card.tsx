import type { ReactNode } from 'react'

export function Card({
  children,
  className = '',
  id,
}: {
  children: ReactNode
  className?: string
  id?: string
}) {
  return (
    <div
      id={id}
      className={`rounded-2xl bg-white p-4 shadow-[0_4px_24px_rgba(15,23,42,0.06)] ${className}`}
    >
      {children}
    </div>
  )
}
