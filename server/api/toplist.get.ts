// server/api/toplist.get.ts
//   ?id=26          单个榜单的歌曲列表（首页/榜单详情用）
//   ?mode=list      返回榜单广场卡片列表（发现页用）
import type { Song } from '../utils/platforms'
import { QQ_TOPIDS, toplistCard } from '../utils/platforms'

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36'

async function fetchJson(url: string, headers: Record<string, string>): Promise<any> {
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(8000) })
  if (!res.ok) throw new Error('http ' + res.status)
  const txt = await res.text()
  try { return JSON.parse(txt) } catch { /* ignore */ }
  const a = txt.indexOf('{'), b = txt.lastIndexOf('}')
  if (a >= 0 && b > a) { try { return JSON.parse(txt.slice(a, b + 1)) } catch { /* ignore */ } }
  return null
}

export default defineEventHandler(async (event) => {
  const q = getQuery(event)

  if (String(q.mode) === 'list') {
    const cards = await Promise.all(QQ_TOPIDS.map((t) => toplistCard(t.id).catch(() => null)))
    return { cards: cards.filter(Boolean) }
  }

  const topId = parseInt(String(q.id || '26')) || 26
  try {
    const j = await fetchJson(
      `https://c.y.qq.com/v8/fcg-bin/fcg_v8_toplist_cp.fcg?tpl=3&page=detail&type=top&topid=${topId}&format=json&inCharset=utf8&outCharset=utf-8&platform=yqq.json`,
      { 'User-Agent': UA, Referer: 'https://y.qq.com/' },
    )
    const info = j?.topinfo || {}
    const list = j?.songlist || []
    const songs: Song[] = list.map((row: any): Song => {
      const d = row.data || row
      return {
        platform: 'tx',
        id: d.songmid,
        name: d.songname || d.title || '',
        artist: (d.singer || []).map((a: any) => a.name).join(' / '),
        album: d.albumname || '',
        albumId: d.albummid || '',
        duration: (d.interval || 0) * 1000,
        cover: d.albummid ? `https://y.qq.com/music/photo_new/T002R300x300M000${d.albummid}.jpg` : '',
      }
    }).filter((s: Song) => s.id).slice(0, 100)
    return { songs, name: info.ListName || '', cover: info.frontPicUrl || info.MacListPicUrl || '' }
  } catch (e) {
    return { songs: [], error: (e as Error).message }
  }
})
