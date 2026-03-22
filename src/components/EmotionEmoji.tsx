import { getEmotionEmojiSrc } from '../assets/emojis'
import { ICON_EMOTION_SM } from './icons/constants'

export function EmotionEmoji({
  emotion,
  className = ICON_EMOTION_SM,
  alt = '',
  'aria-hidden': ariaHidden,
}: {
  emotion: string
  className?: string
  alt?: string
  'aria-hidden'?: boolean | 'true' | 'false'
}) {
  return (
    <img
      src={getEmotionEmojiSrc(emotion)}
      alt={ariaHidden ? '' : alt}
      aria-hidden={ariaHidden}
      className={`inline-block select-none object-contain ${className}`}
      draggable={false}
    />
  )
}
