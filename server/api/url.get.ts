// server/api/url.get.ts  ?platform=tx&id=...&quality=320k&title=&artist=
// 返回真实可播放直链（已跟随302，含跨平台兜底）。前端用 /api/proxy 包一层避免混合内容/跨域。
import { resolvePlayable } from '../utils/platforms'
import type { Platform, Quality } from '../utils/lxSource'

export default defineEventHandler(async (event) => {
  const q = getQuery(event)
  const platform = String(q.platform || 'tx') as Platform
  const id = String(q.id || '').trim()
  const quality = (String(q.quality || '320k') as Quality)
  const title = String(q.title || '')
  const artist = String(q.artist || '')
  if (!id) throw createError({ statusCode: 400, message: '缺少歌曲id' })
  try {
    const url = await resolvePlayable(platform, id, quality, title, artist)
    return { url }
  } catch (e) {
    throw createError({ statusCode: 502, message: (e as Error).message || '解析失败' })
  }
})
