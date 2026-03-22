export function Waveform({ active = true }: { active?: boolean }) {
  return (
    <div
      className="flex h-6 items-end gap-0.5"
      aria-hidden
    >
      {[4, 7, 5, 9, 6, 8, 5, 7].map((h, i) => (
        <span
          key={i}
          className={`w-0.5 rounded-full bg-echo-primary/80 ${active ? 'animate-pulse' : ''}`}
          style={{
            height: `${h * 2}px`,
            animationDelay: `${i * 80}ms`,
            animationDuration: '0.9s',
          }}
        />
      ))}
    </div>
  )
}
