// server/utils/platforms.ts
// 各音乐平台公开搜索接口，输出统一的歌曲结构。
// 播放直链由 lxSource(音源)负责；这里只做搜索/封面取址。
import type { Platform } from './lxSource'
import { getMusicUrl } from './lxSource'
import type { Quality } from './lxSource'

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36'

export interface Song {
  platform: Platform
  id: string          // 喂给音源的标识：tx/wy/mg=songmid, kw=rid, kg=hash
  name: string
  artist: string
  album: string
  albumId?: string
  duration: number    // ms
  cover?: string
}

async function fetchText(url: string, headers: Record<string, string>, timeout = 8000): Promise<string> {
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(timeout) })
  if (!res.ok) throw new Error('http ' + res.status)
  return res.text()
}
async function fetchJson(url: string, headers: Record<string, string>, timeout = 8000): Promise<any> {
  const txt = await fetchText(url, headers, timeout)
  try { return JSON.parse(txt) } catch { /* 可能带回调包裹 */ }
  const a = txt.indexOf('{'), b = txt.lastIndexOf('}')
  if (a >= 0 && b > a) { try { return JSON.parse(txt.slice(a, b + 1)) } catch { /* ignore */ } }
  return null
}

// ---- QQ 音乐 ----
const QQ_HEADERS = { 'User-Agent': UA, Referer: 'https://y.qq.com/' }
async function searchQQ(kw: string, limit: number): Promise<Song[]> {
  const j = await fetchJson(`https://c.y.qq.com/soso/fcgi-bin/client_search_cp?format=json&p=1&n=${limit}&w=${encodeURIComponent(kw)}`, QQ_HEADERS)
  const list = j?.data?.song?.list || []
  return list.map((s: any): Song => ({
    platform: 'tx',
    id: s.songmid,
    name: s.songname || s.title || '',
    artist: (s.singer || []).map((a: any) => a.name).join(' / '),
    album: s.albumname || '',
    albumId: s.albummid || '',
    duration: (s.interval || 0) * 1000,
    cover: s.albummid ? `https://y.qq.com/music/photo_new/T002R300x300M000${s.albummid}.jpg` : '',
  }))
}

// ---- 网易云（播放不可用，仅搜索/歌词）----
const NE_HEADERS = { 'User-Agent': UA, Referer: 'https://music.163.com/', Cookie: 'os=pc; appver=2.9.7;' }
async function searchWY(kw: string, limit: number): Promise<Song[]> {
  const j = await fetchJson(`https://music.163.com/api/search/get/web?s=${encodeURIComponent(kw)}&type=1&offset=0&total=true&limit=${limit}`, NE_HEADERS)
  const list = j?.result?.songs || []
  return list.map((s: any): Song => ({
    platform: 'wy',
    id: String(s.id),
    name: s.name || '',
    artist: (s.artists || []).map((a: any) => a.name).join(' / '),
    album: s.album?.name || '',
    albumId: s.album?.id ? String(s.album.id) : '',
    duration: s.duration || 0,
    cover: s.album?.picUrl ? s.album.picUrl + '?param=300y300' : '',
  }))
}

// ---- 酷我 ----
async function searchKW(kw: string, limit: number): Promise<Song[]> {
  const url = `http://search.kuwo.cn/r.s?all=${encodeURIComponent(kw)}&ft=music&client=kt&pn=0&rn=${limit}&rformat=json&encoding=utf8&vipver=1&plat=web_www&cluster=0&strategy=2012&show_copyright_off=1&searchapi=6&newsearch=1`
  let txt = await fetchText(url, { 'User-Agent': UA })
  // 酷我返回非标准 json：单引号包裹
  txt = txt.replace(/'/g, '"')
  let j: any = null
  try { j = JSON.parse(txt) } catch { return [] }
  const list = j?.abslist || []
  return list.map((s: any): Song => {
    const rid = String(s.DC_TARGETID || (s.MUSICRID || '').replace('MUSIC_', ''))
    return {
      platform: 'kw',
      id: rid,
      name: (s.SONGNAME || '').replace(/&nbsp;/g, ' '),
      artist: (s.ARTIST || '').replace(/&nbsp;/g, ' '),
      album: (s.ALBUM || '').replace(/&nbsp;/g, ' '),
      albumId: s.ALBUMID || '',
      duration: (parseInt(s.DURATION) || 0) * 1000,
      cover: rid ? `https://img1.kuwo.cn/star/albumcover/300/0/0/${rid}.jpg` : '',
    }
  })
}

// ---- 酷狗 ----
async function searchKG(kw: string, limit: number): Promise<Song[]> {
  const j = await fetchJson(
    `https://songsearch.kugou.com/song_search_v2?keyword=${encodeURIComponent(kw)}&page=1&pagesize=${limit}&platform=WebFilter`,
    { 'User-Agent': UA, Referer: 'https://www.kugou.com/' },
  )
  const list = j?.data?.lists || []
  return list.map((s: any): Song => ({
    platform: 'kg',
    id: s.FileHash,
    name: (s.SongName || '').replace(/<\/?em>/g, ''),
    artist: (s.SingerName || '').replace(/<\/?em>/g, ''),
    album: (s.AlbumName || '').replace(/<\/?em>/g, ''),
    albumId: s.AlbumID || '',
    duration: (s.Duration || 0) * 1000,
    cover: '',
  }))
}

const SEARCHERS: Record<Platform, (kw: string, limit: number) => Promise<Song[]>> = {
  tx: searchQQ,
  wy: searchWY,
  kw: searchKW,
  kg: searchKG,
  mg: searchQQ, // 占位：mg 暂用 QQ 兜底搜索（咪咕搜索接口后续补）
}

export async function search(platform: Platform, kw: string, limit = 30): Promise<Song[]> {
  const fn = SEARCHERS[platform]
  if (!fn) return []
  try { return await fn(kw, limit) } catch { return [] }
}

export const PLATFORM_LABELS: Record<Platform, string> = {
  tx: 'QQ音乐', kw: '酷我', kg: '酷狗', wy: '网易云', mg: '咪咕',
}

// ============ QQ 详情：专辑 / 歌单 / 歌手 / 榜单 ============
function qqSongRow(s: any): Song {
  return {
    platform: 'tx',
    id: s.songmid,
    name: s.songname || s.title || '',
    artist: (s.singer || []).map((a: any) => a.name).join(' / '),
    album: s.albumname || '',
    albumId: s.albummid || '',
    duration: (s.interval || 0) * 1000,
    cover: s.albummid ? `https://y.qq.com/music/photo_new/T002R300x300M000${s.albummid}.jpg` : '',
  }
}

export interface AlbumDetail { name: string; singer: string; cover: string; desc: string; date: string; songs: Song[] }
export async function albumDetail(albummid: string): Promise<AlbumDetail | null> {
  const j = await fetchJson(`https://c.y.qq.com/v8/fcg-bin/fcg_v8_album_info_cp.fcg?albummid=${albummid}&format=json&newsong=1`, QQ_HEADERS)
  const d = j?.data
  if (!d) return null
  const songs = (d.list || []).map(qqSongRow).filter((s: Song) => s.id)
  return {
    name: d.name || d.albumname || '',
    singer: (d.singername || ''),
    cover: `https://y.qq.com/music/photo_new/T002R500x500M000${albummid}.jpg`,
    desc: (d.desc || '').replace(/<[^>]+>/g, '').trim(),
    date: d.aDate || d.ctime || '',
    songs,
  }
}

export interface PlaylistDetail { name: string; cover: string; desc: string; creator: string; songs: Song[] }
export async function playlistDetail(disstid: string): Promise<PlaylistDetail | null> {
  const j = await fetchJson(`https://c.y.qq.com/qzone/fcg-bin/fcg_ucc_getcdinfo_byids_cp.fcg?type=1&utf8=1&disstid=${disstid}&format=json&loginUin=0`, QQ_HEADERS)
  const cd = j?.cdlist?.[0]
  if (!cd) return null
  const songs = (cd.songlist || []).map(qqSongRow).filter((s: Song) => s.id)
  return {
    name: cd.dissname || '',
    cover: cd.logo || (songs[0]?.cover || ''),
    desc: (cd.desc || '').replace(/<[^>]+>/g, '').trim(),
    creator: cd.nickname || '',
    songs,
  }
}

// 歌手：用搜索该歌手名的单曲作为内容（QQ 旧歌手歌曲接口已失效），可靠够用
export async function singerSongs(name: string, limit = 40): Promise<Song[]> {
  return searchQQ(name, limit)
}

// 榜单广场：用已知 topid 列表（QQ 巅峰榜），逐个取榜名+封面
export const QQ_TOPIDS = [
  { id: 26, name: '热歌榜' },
  { id: 4, name: '流行指数榜' },
  { id: 27, name: '新歌榜' },
  { id: 62, name: '飙升榜' },
  { id: 5, name: '内地榜' },
  { id: 6, name: '港台榜' },
  { id: 3, name: '欧美榜' },
  { id: 16, name: '韩国榜' },
  { id: 17, name: '日本榜' },
  { id: 28, name: '网络榜' },
]

export interface TopCard { id: number; name: string; cover: string; topSongs: string[] }
export async function toplistCard(topid: number): Promise<TopCard | null> {
  const j = await fetchJson(`https://c.y.qq.com/v8/fcg-bin/fcg_v8_toplist_cp.fcg?tpl=3&page=detail&type=top&topid=${topid}&format=json`, QQ_HEADERS)
  if (!j) return null
  const info = j.topinfo || {}
  const list = j.songlist || []
  const topSongs = list.slice(0, 3).map((row: any) => {
    const d = row.data || row
    return `${d.songname} - ${(d.singer || []).map((a: any) => a.name).join('/')}`
  })
  return {
    id: topid,
    name: info.ListName || '',
    cover: info.frontPicUrl || info.MacListPicUrl || (list[0]?.data?.albummid ? `https://y.qq.com/music/photo_new/T002R300x300M000${list[0].data.albummid}.jpg` : ''),
    topSongs,
  }
}

// 歌手搜索（返回歌手卡片信息）
export interface SingerCard { mid: string; name: string; cover: string; songNum: number }
export async function searchSingers(kw: string, limit = 8): Promise<SingerCard[]> {
  const j = await fetchJson(`https://c.y.qq.com/soso/fcgi-bin/client_search_cp?format=json&p=1&n=${limit}&w=${encodeURIComponent(kw)}&t=9`, QQ_HEADERS)
  const list = j?.data?.singer?.list || []
  return list.map((s: any): SingerCard => ({
    mid: s.singerMID || s.singer_mid,
    name: s.singerName || s.singer_name,
    cover: s.singerPic || ((s.singerMID || s.singer_mid) ? `https://y.qq.com/music/photo_new/T001R300x300M000${s.singerMID || s.singer_mid}.jpg` : ''),
    songNum: s.songNum || s.song_num || 0,
  }))
}

// 专辑搜索
export interface AlbumCard { mid: string; name: string; singer: string; cover: string }
export async function searchAlbums(kw: string, limit = 12): Promise<AlbumCard[]> {
  const j = await fetchJson(`https://c.y.qq.com/soso/fcgi-bin/client_search_cp?format=json&p=1&n=${limit}&w=${encodeURIComponent(kw)}&t=8`, QQ_HEADERS)
  const list = j?.data?.album?.list || []
  return list.map((a: any): AlbumCard => ({
    mid: a.albumMID || a.albummid,
    name: a.albumName || a.albumname,
    singer: (a.singer_list || a.singer || []).map((x: any) => x.name).join(' / '),
    cover: (a.albumMID || a.albummid) ? `https://y.qq.com/music/photo_new/T002R300x300M000${a.albumMID || a.albummid}.jpg` : '',
  }))
}

// ============ 跨平台播放兜底解析 ============
// 先按原平台取直链；失败则用 标题+歌手 在其它平台搜索同名曲再取直链。
// （音源某平台代理临时挂掉时，仍能从别的平台播到同一首歌。）
function normName(s: string): string {
  return (s || '').toLowerCase().replace(/[\s\-_'’"·.,!?()（）【】\[\]]/g, '').replace(/feat\.?.*/i, '')
}
function matchSong(list: Song[], title: string, artist: string): Song | null {
  const tt = normName(title), ta = normName(artist)
  let best: Song | null = null, bestScore = -1
  for (const s of list) {
    const nm = normName(s.name), ar = normName(s.artist)
    let score = 0
    if (nm && nm === tt) score += 5
    else if (nm && tt && (nm.includes(tt) || tt.includes(nm))) score += 3
    if (ta && ar && (ar.includes(ta) || ta.includes(ar))) score += 3
    if (score > bestScore) { bestScore = score; best = s }
  }
  return bestScore >= 3 ? best : null
}

export async function resolvePlayable(
  platform: Platform, id: string, quality: Quality,
  title?: string, artist?: string,
): Promise<string> {
  const musicInfo = platform === 'kg' ? { hash: id } : { songmid: id }
  // 1) 原平台优先（网易云播放不可用，直接跳过尝试）
  if (platform !== 'wy') {
    try { return await getMusicUrl(platform, musicInfo, quality) } catch { /* 落到兜底 */ }
  }
  // 2) 跨平台兜底：用 标题+歌手 搜其它平台
  if (title) {
    const order: Platform[] = ['kw', 'kg', 'tx'].filter((p) => p !== platform) as Platform[]
    const kw = `${title} ${artist || ''}`.trim()
    for (const fb of order) {
      try {
        const list = await search(fb, kw, 10)
        const hit = matchSong(list, title, artist || '')
        if (!hit) continue
        return await getMusicUrl(fb, fb === 'kg' ? { hash: hit.id } : { songmid: hit.id }, quality)
      } catch { /* 试下一个平台 */ }
    }
  }
  throw new Error('全部音源均无法解析该曲')
}
