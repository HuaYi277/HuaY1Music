// server/api/lyric.get.ts  ?platform=tx&id=...  或  ?title=&artist=
// 优先用平台自身歌词接口；拿不到再多源(QQ→网易→lrclib)兜底。返回带时间戳的 lrc。
import type { Platform } from '../utils/lxSource'

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36'

function hasTimestamps(lrc: any): lrc is string {
  return typeof lrc === 'string' && /\[\d{1,2}:\d{2}/.test(lrc)
}
function decodeEntities(s: string): string {
  return (s || '')
    .replace(/&apos;/g, "'").replace(/&quot;/g, '"')
    .replace(/&gt;/g, '>').replace(/&lt;/g, '<')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
    .replace(/&amp;/g, '&')
}
async function fetchJson(url: string, headers: Record<string, string>): Promise<any> {
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(7000) })
  if (!res.ok) throw new Error('http ' + res.status)
  const txt = await res.text()
  try { return JSON.parse(txt) } catch { /* callback 包裹 */ }
  const a = txt.indexOf('{'), b = txt.lastIndexOf('}')
  if (a >= 0 && b > a) { try { return JSON.parse(txt.slice(a, b + 1)) } catch { /* ignore */ } }
  return null
}

// 平台直取
async function lyricByPlatform(platform: Platform, id: string): Promise<string> {
  if (platform === 'tx') {
    const j = await fetchJson(`https://c.y.qq.com/lyric/fcgi-bin/fcg_query_lyric_new.fcg?songmid=${id}&format=json&nobase64=1&g_tk=5381`, { 'User-Agent': UA, Referer: 'https://y.qq.com/' })
    const lrc = decodeEntities(j?.lyric || '')
    if (hasTimestamps(lrc)) return lrc
  } else if (platform === 'wy') {
    const j = await fetchJson(`https://music.163.com/api/song/lyric?id=${id}&lv=1&kv=1&tv=-1`, { 'User-Agent': UA, Referer: 'https://music.163.com/', Cookie: 'os=pc; appver=2.9.7;' })
    const lrc = j?.lrc?.lyric
    if (hasTimestamps(lrc)) return lrc
  } else if (platform === 'kw') {
    const j = await fetchJson(`https://m.kuwo.cn/newh5/singles/songinfoandlrc?musicId=${id}`, { 'User-Agent': UA, Referer: 'https://m.kuwo.cn/' })
    const arr = j?.data?.lrclist
    if (Array.isArray(arr) && arr.length) {
      const lrc = arr.map((x: any) => {
        const t = parseFloat(x.time) || 0
        const mm = String(Math.floor(t / 60)).padStart(2, '0')
        const ss = (t % 60).toFixed(2).padStart(5, '0')
        return `[${mm}:${ss}]${x.lineLyric || ''}`
      }).join('\n')
      if (hasTimestamps(lrc)) return lrc
    }
  }
  return ''
}

// 多源兜底（按 title/artist 反查）
async function lyricByMeta(title: string, artist: string): Promise<string> {
  // QQ 搜索 -> 歌词
  try {
    const s = await fetchJson(`https://c.y.qq.com/soso/fcgi-bin/client_search_cp?format=json&p=1&n=5&w=${encodeURIComponent(title + ' ' + artist)}`, { 'User-Agent': UA, Referer: 'https://y.qq.com/' })
    const mid = s?.data?.song?.list?.[0]?.songmid
    if (mid) {
      const lrc = await lyricByPlatform('tx', mid)
      if (lrc) return lrc
    }
  } catch { /* ignore */ }
  // lrclib 国际兜底
  try {
    const sq = new URLSearchParams({ track_name: title, artist_name: artist })
    const res = await fetch('https://lrclib.net/api/search?' + sq.toString(), { headers: { 'User-Agent': 'car-music-center' }, signal: AbortSignal.timeout(7000) })
    if (res.ok) {
      const arr: any = await res.json()
      const hit = Array.isArray(arr) ? arr.find((x) => hasTimestamps(x?.syncedLyrics)) : null
      if (hit) return hit.syncedLyrics
    }
  } catch { /* ignore */ }
  return ''
}

export default defineEventHandler(async (event) => {
  const q = getQuery(event)
  const platform = String(q.platform || '') as Platform
  const id = String(q.id || '').trim()
  const title = String(q.title || '').trim()
  const artist = String(q.artist || '').trim()

  let lrc = ''
  if (platform && id) {
    try { lrc = await lyricByPlatform(platform, id) } catch { /* ignore */ }
  }
  if (!lrc && title) {
    try { lrc = await lyricByMeta(title, artist) } catch { /* ignore */ }
  }
  return { lrc }
})
