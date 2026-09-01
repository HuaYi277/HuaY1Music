// server/utils/smtcBus.ts
// SMTC 中转：spawn PowerShell 读系统媒体会话，广播给所有 WebSocket 连接；
// 收到客户端指令再 spawn 一次 PowerShell 执行；
// 换歌时多源（网易云 → QQ → lrclib）反查【封面 + 同步歌词】。
import { spawn } from 'node:child_process'
import { resolve } from 'node:path'
import { Buffer } from 'node:buffer'

interface Peer { send: (data: string) => void }
interface State {
  type: 'state'
  hasSession: boolean
  status?: string
  title?: string
  artist?: string
  album?: string
  position?: number
  duration?: number
  trackId?: string
  app?: string
}

const PS = 'powershell.exe'
const SCRIPT = () => resolve(process.cwd(), 'server', 'smtc.ps1')
const METER = () => resolve(process.cwd(), 'server', 'meter.ps1')
const PS_ARGS = ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File']
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36'

const peers = new Set<Peer>()
let latestState: State = { type: 'state', hasSession: false }
let latestCover: { type: 'cover'; trackId: string; data: string } | null = null
let latestLyrics: { type: 'lyrics'; trackId: string; lrc: string } | null = null

let started = false
let enrichId = '' // 当前正在处理的 trackId（用于丢弃过期异步结果）

function broadcast(obj: unknown) {
  const data = JSON.stringify(obj)
  for (const p of peers) {
    try {
      const r: any = p.send(data)
      // 吞掉异步发送拒绝（如手机突然断网导致 ECONNRESET），并清理死连接
      if (r && typeof r.catch === 'function') r.catch(() => peers.delete(p))
    } catch { peers.delete(p) }
  }
}

export function addPeer(peer: Peer) {
  peers.add(peer)
  try {
    peer.send(JSON.stringify(latestState))
    if (latestCover) peer.send(JSON.stringify(latestCover))
    if (latestLyrics) peer.send(JSON.stringify(latestLyrics))
  } catch { /* ignore */ }
}

export function removePeer(peer: Peer) {
  peers.delete(peer)
}

export function handleClientMessage(raw: string) {
  let msg: { action?: string; position?: number }
  try { msg = JSON.parse(raw) } catch { return }
  const action = msg?.action
  const allowed = ['play', 'pause', 'playpause', 'next', 'prev']
  const args = [...PS_ARGS, SCRIPT(), '-Action', action as string]
  if (action === 'seek') {
    const pos = Math.round(Number(msg.position))
    if (!Number.isFinite(pos) || pos < 0) return
    args.push('-Position', String(pos))
  } else if (!action || !allowed.includes(action)) {
    return
  }
  try {
    const p = spawn(PS, args, { windowsHide: true })
    p.on('error', () => { /* ignore */ })
  } catch { /* ignore */ }
}

// ---------------- 监视进程 ----------------
export function startSmtc() {
  if (started) return
  started = true
  spawnWatcher()
  spawnMeter()
}

// 实时音量峰值采集进程（驱动“动感”背景）
function spawnMeter() {
  let child
  try {
    child = spawn(PS, [...PS_ARGS, METER()], { windowsHide: true })
  } catch {
    setTimeout(spawnMeter, 4000)
    return
  }
  let buf = ''
  child.stdout.setEncoding('utf8')
  child.stdout.on('data', (chunk: string) => {
    buf += chunk
    let nl: number
    while ((nl = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, nl).trim()
      buf = buf.slice(nl + 1)
      if (!line) continue
      const v = parseFloat(line)
      if (!Number.isNaN(v)) broadcast({ type: 'level', v })
    }
  })
  child.on('exit', () => { setTimeout(spawnMeter, 4000) })
  child.on('error', () => { /* spawn 失败由 exit 兜底重启 */ })
}

function spawnWatcher() {
  let child
  try {
    child = spawn(PS, [...PS_ARGS, SCRIPT()], { windowsHide: true })
  } catch {
    setTimeout(spawnWatcher, 3000)
    return
  }
  let buf = ''
  child.stdout.setEncoding('utf8')
  child.stdout.on('data', (chunk: string) => {
    buf += chunk
    let nl: number
    while ((nl = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, nl).trim()
      buf = buf.slice(nl + 1)
      if (line) handleLine(line)
    }
  })
  child.on('exit', () => { setTimeout(spawnWatcher, 3000) })
  child.on('error', () => { /* spawn 失败由 exit 兜底重启 */ })
}

function handleLine(line: string) {
  let obj: any
  try { obj = JSON.parse(line) } catch { return }

  if (obj.type === 'state') {
    latestState = obj
    broadcast(obj)
    if (obj.hasSession && obj.title) onTrack(obj)
  } else if (obj.type === 'cover') {
    // 仅当播放器自己提供了封面（非空）时采用
    if (obj.data) {
      latestCover = obj
      broadcast(obj)
    }
  }
}

function onTrack(state: State) {
  if (state.trackId === enrichId) return
  enrichId = state.trackId || ''
  // 立刻清掉上一首的歌词/封面，避免串台
  latestLyrics = { type: 'lyrics', trackId: enrichId, lrc: '' }
  latestCover = { type: 'cover', trackId: enrichId, data: '' }
  broadcast(latestLyrics)
  broadcast(latestCover)
  enrichTrack(state)
}

async function enrichTrack(state: State) {
  const id = state.trackId || ''
  const meta = await fetchMeta(state)
  if (id !== enrichId) return // 处理期间又换歌了

  if (meta.lrc) {
    latestLyrics = { type: 'lyrics', trackId: id, lrc: meta.lrc }
    broadcast(latestLyrics)
  }
  // 播放器没给封面时，用在线封面
  const hasNative = latestCover && latestCover.trackId === id && latestCover.data
  if (meta.coverUrl && !hasNative) {
    const dataUrl = await urlToDataUrl(meta.coverUrl)
    if (id !== enrichId || !dataUrl) return
    const stillNoNative = !(latestCover && latestCover.trackId === id && latestCover.data)
    if (stillNoNative) {
      latestCover = { type: 'cover', trackId: id, data: dataUrl }
      broadcast(latestCover)
    }
  }
}

// ================= 多源元数据 =================
interface Meta { coverUrl?: string; lrc?: string }

async function fetchMeta(state: State): Promise<Meta> {
  const wantCover = !(latestCover && latestCover.trackId === state.trackId && latestCover.data)
  const out: Meta = {}
  // QQ 在国内最稳、匹配最准；网易云次之（web 接口有频率限制）；lrclib 兜国际曲
  const providers = [qqProvider, neteaseProvider, lrclibProvider]
  for (const p of providers) {
    if (out.lrc && (!wantCover || out.coverUrl)) break
    try {
      const r = await p(state, wantCover && !out.coverUrl)
      if (r) {
        if (!out.lrc && r.lrc) out.lrc = r.lrc
        if (!out.coverUrl && r.coverUrl) out.coverUrl = r.coverUrl
      }
    } catch { /* 单个源失败不影响其它 */ }
  }
  return out
}

// ---- 网易云 ----
const NE_HEADERS = { 'User-Agent': UA, 'Referer': 'https://music.163.com/', 'Cookie': 'os=pc; appver=2.9.7;' }
async function neteaseProvider(state: State, wantCover: boolean): Promise<Meta> {
  const q = `${state.title} ${state.artist}`.trim()
  const search = await fetchJson(`https://music.163.com/api/search/get/web?s=${encodeURIComponent(q)}&type=1&offset=0&total=true&limit=10`, NE_HEADERS)
  const songs = search?.result?.songs
  const best = pickBest(songs, state, (s: any) => s.name, (s: any) => (s.artists || []).map((a: any) => a.name), (s: any) => s.duration)
  if (!best) return {}
  const out: Meta = {}
  try {
    const ly = await fetchJson(`https://music.163.com/api/song/lyric?id=${best.id}&lv=1&kv=1&tv=-1`, NE_HEADERS)
    const lrc = ly?.lrc?.lyric
    if (hasTimestamps(lrc)) out.lrc = lrc
  } catch { /* ignore */ }
  if (wantCover) {
    try {
      const det = await fetchJson(`https://music.163.com/api/song/detail/?ids=%5B${best.id}%5D`, NE_HEADERS)
      const pic = det?.songs?.[0]?.album?.picUrl
      if (pic) out.coverUrl = pic + '?param=512y512'
    } catch { /* ignore */ }
  }
  return out
}

// ---- QQ 音乐 ----
const QQ_HEADERS = { 'User-Agent': UA, 'Referer': 'https://y.qq.com/' }
async function qqProvider(state: State, wantCover: boolean): Promise<Meta> {
  const q = `${state.title} ${state.artist}`.trim()
  const search = await fetchJson(`https://c.y.qq.com/soso/fcgi-bin/client_search_cp?format=json&p=1&n=10&w=${encodeURIComponent(q)}`, QQ_HEADERS)
  const list = search?.data?.song?.list
  const best = pickBest(list, state, (s: any) => s.songname || s.title, (s: any) => (s.singer || []).map((a: any) => a.name), () => 0)
  if (!best) return {}
  const out: Meta = {}
  try {
    const lyr = await fetchJson(`https://c.y.qq.com/lyric/fcgi-bin/fcg_query_lyric_new.fcg?songmid=${best.songmid}&format=json&nobase64=1&g_tk=5381`, QQ_HEADERS)
    const lrc = decodeEntities(lyr?.lyric || '')
    if (hasTimestamps(lrc)) out.lrc = lrc
  } catch { /* ignore */ }
  if (wantCover && best.albummid) {
    out.coverUrl = `https://y.qq.com/music/photo_new/T002R500x500M000${best.albummid}.jpg`
  }
  return out
}

// ---- lrclib（国际兜底，仅歌词）----
async function lrclibProvider(state: State): Promise<Meta> {
  const headers = { 'User-Agent': 'car-music-center' }
  const durSec = state.duration ? Math.round(state.duration / 1000) : 0
  const q = new URLSearchParams({ artist_name: state.artist || '', track_name: state.title || '' })
  if (state.album) q.set('album_name', state.album)
  if (durSec) q.set('duration', String(durSec))
  let res = await fetch('https://lrclib.net/api/get?' + q.toString(), { headers, signal: AbortSignal.timeout(7000) })
  if (res.ok) {
    const j: any = await res.json()
    if (hasTimestamps(j?.syncedLyrics)) return { lrc: j.syncedLyrics }
  }
  const sq = new URLSearchParams({ track_name: state.title || '', artist_name: state.artist || '' })
  res = await fetch('https://lrclib.net/api/search?' + sq.toString(), { headers, signal: AbortSignal.timeout(7000) })
  if (res.ok) {
    const arr: any = await res.json()
    const hit = Array.isArray(arr) ? arr.find((x) => hasTimestamps(x?.syncedLyrics)) : null
    if (hit) return { lrc: hit.syncedLyrics }
  }
  return {}
}

// ---------------- 工具 ----------------
async function fetchJson(url: string, headers: Record<string, string>): Promise<any> {
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(7000) })
  if (!res.ok) throw new Error('http ' + res.status)
  const txt = await res.text()
  try { return JSON.parse(txt) } catch { /* 可能带 callback 包裹 */ }
  const a = txt.indexOf('{'), b = txt.lastIndexOf('}')
  if (a >= 0 && b > a) { try { return JSON.parse(txt.slice(a, b + 1)) } catch { /* ignore */ } }
  return null
}

async function urlToDataUrl(url: string): Promise<string> {
  try {
    const referer = url.includes('music.163') || url.includes('126.net') ? 'https://music.163.com/'
      : url.includes('qq.com') ? 'https://y.qq.com/' : ''
    const res = await fetch(url, {
      headers: { 'User-Agent': UA, ...(referer ? { Referer: referer } : {}) },
      signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) return ''
    const ct = res.headers.get('content-type') || 'image/jpeg'
    const buf = Buffer.from(await res.arrayBuffer())
    if (buf.length > 5_000_000 || buf.length < 100) return ''
    return `data:${ct};base64,${buf.toString('base64')}`
  } catch { return '' }
}

function norm(s: string): string {
  return (s || '').toLowerCase()
    .replace(/[\s\-_'’"·.,!?()（）【】\[\]]/g, '')
    .replace(/feat\.?.*/i, '')
}

function pickBest(
  list: any[],
  target: State,
  getName: (x: any) => string,
  getArtists: (x: any) => string[],
  getDuration: (x: any) => number,
): any {
  if (!Array.isArray(list) || !list.length) return null
  const tt = norm(target.title || '')
  const ta = norm(target.artist || '')
  let best: any = null, bestScore = -1
  for (const it of list) {
    const nm = norm(getName(it))
    const ars = (getArtists(it) || []).map(norm)
    let score = 0
    if (nm && nm === tt) score += 5
    else if (nm && tt && (nm.includes(tt) || tt.includes(nm))) score += 3
    // 精确歌手优先于「包含」，避免选到同名翻唱/纯音乐版
    if (ta && ars.some((a) => a && a === ta)) score += 4
    else if (ta && ars.some((a) => a && (a.includes(ta) || ta.includes(a)))) score += 2
    const dur = getDuration(it)
    if (target.duration && dur && Math.abs(dur - target.duration) < 3000) score += 1
    if (score > bestScore) { bestScore = score; best = it }
  }
  return bestScore >= 3 ? best : null
}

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
