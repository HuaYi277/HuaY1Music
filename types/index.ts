// types/index.ts —— 前端共享类型
export type Platform = 'tx' | 'kw' | 'kg' | 'wy' | 'mg'

export interface Song {
  platform: Platform
  id: string
  name: string
  artist: string
  album: string
  albumId?: string
  duration: number
  cover?: string
}
