export const DAILY_QUOTES = [
  '温柔地对待自己，情绪会来，也会走。',
  '慢一点也没关系，你已经在路上了。',
  '今天的你，也值得被好好看见。',
  '不必一直坚强，脆弱也是力量的一部分。',
  '呼吸之间，给自己一点点空间。',
  '小步前进，也是前进。',
  '允许暂停，是重新出发的开始。',
]

export function pickDailyQuote(seed?: string): string {
  const s = seed ?? new Date().toDateString()
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0
  return DAILY_QUOTES[h % DAILY_QUOTES.length]
}
