// server/api/search.get.ts
//   ?platform=tx&kw=...&limit=30        单曲搜索
//   ?kw=...&type=album|singer           QQ 专辑/歌手搜索（仅 QQ）
import { search, searchAlbums, searchSingers } from '../utils/platforms'
import type { Platform } from '../utils/lxSource'

const VALID: Platform[] = ['tx', 'kw', 'kg', 'wy', 'mg']

export default defineEventHandler(async (event) => {
  const q = getQuery(event)
  const kw = String(q.kw || '').trim()
  const type = String(q.type || 'song')
  if (!kw) return { songs: [] }

  if (type === 'album') {
    const albums = await searchAlbums(kw, 12).catch(() => [])
    return { albums }
  }
  if (type === 'singer') {
    const singers = await searchSingers(kw, 8).catch(() => [])
    return { singers }
  }

  const platform = String(q.platform || 'tx') as Platform
  const limit = Math.min(50, Math.max(1, parseInt(String(q.limit || '30')) || 30))
  if (!VALID.includes(platform)) return { songs: [] }
  const songs = await search(platform, kw, limit)
  return { platform, kw, songs }
})
