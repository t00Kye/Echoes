import angryUrl from './emotion-angry.svg'
import calmUrl from './emotion-calm.svg'
import happyUrl from './emotion-happy.svg'
import neutralUrl from './emotion-neutral.svg'
import sadUrl from './emotion-sad.svg'

const byEmotion = {
  开心: happyUrl,
  平静: calmUrl,
  低落: sadUrl,
  愤怒: angryUrl,
} as const

/** Echoes 专用情绪插画（扁平纯色） */
export const emotionEmojiAssets = {
  ...byEmotion,
  default: neutralUrl,
} as const

export type EmotionEmojiId = keyof typeof byEmotion

/** 从情绪文案（可含「、」多选）取首张插画 URL */
export function getEmotionEmojiSrc(emotionLabel: string): string {
  const first = emotionLabel.split(/[,，、]/)[0]?.trim() ?? ''
  if (first in byEmotion) {
    return byEmotion[first as EmotionEmojiId]
  }
  return neutralUrl
}

export { angryUrl, calmUrl, happyUrl, neutralUrl, sadUrl }
