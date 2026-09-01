// server/api/proxy.get.ts  ?platform=tx&id=...&quality=320k&title=&artist=  [或 ?url=<直链>]
// 同源音频流代理，转发 Range（seek + 老 webview 必需），让 <audio> 与频谱可视化都可用。
// 解析走 resolvePlayable：原平台失败时自动跨平台兜底同名曲。
import { resolvePlayable } from '../utils/platforms'
import type { Platform, Quality } from '../utils/lxSource'

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36'

export default defineEventHandler(async (event) => {
  const q = getQuery(event)
  let target = String(q.url || '')

  if (!target) {
    const platform = String(q.platform || 'tx') as Platform
    const id = String(q.id || '').trim()
    const quality = String(q.quality || '320k') as Quality
    const title = String(q.title || '')
    const artist = String(q.artist || '')
    if (!id) throw createError({ statusCode: 400, message: '缺少参数' })
    try {
      target = await resolvePlayable(platform, id, quality, title, artist)
    } catch (e) {
      throw createError({ statusCode: 502, message: (e as Error).message })
    }
  }
  if (!/^https?:\/\//.test(target)) throw createError({ statusCode: 400, message: '非法地址' })

  const range = getRequestHeader(event, 'range')
  const upstream = await fetch(target, {
    headers: {
      'User-Agent': UA,
      ...(range ? { Range: range } : {}),
    },
    redirect: 'follow',
  })

  if (!upstream.ok && upstream.status !== 206) {
    throw createError({ statusCode: 502, message: '上游 ' + upstream.status })
  }

  setResponseStatus(event, upstream.status)
  const passHeaders = ['content-type', 'content-length', 'content-range', 'accept-ranges', 'cache-control']
  for (const h of passHeaders) {
    const v = upstream.headers.get(h)
    if (v) setResponseHeader(event, h, v)
  }
  if (!upstream.headers.get('accept-ranges')) setResponseHeader(event, 'accept-ranges', 'bytes')
  if (!upstream.headers.get('content-type')) setResponseHeader(event, 'content-type', 'audio/mpeg')
  setResponseHeader(event, 'access-control-allow-origin', '*')

  return upstream.body
})
