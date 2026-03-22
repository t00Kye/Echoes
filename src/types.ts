export interface EchoRecord {
  id: string
  emotion: string
  intensity: number
  diary: string
  voiceText: string
  images: string[]
  tags: string[]
  createdAt: string
}

export interface UserProfile {
  displayName: string
}
