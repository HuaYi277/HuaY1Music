// server/utils/lxSource.ts
// LX Music 自定义音源沙箱：装载音源脚本，对外提供 getMusicUrl()。
// 音源脚本注册 request 事件处理器，收到 {source, action:'musicUrl', info} 返回代理直链。
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const SOURCE_FILE = () => resolve(process.cwd(), 'server', 'sources', 'changqing.js')

type Quality = '128k' | '320k' | 'flac'
type Platform = 'kw' | 'kg' | 'wy' | 'tx' | 'mg'

interface MusicInfo {
  songmid?: string
  hash?: string
  songId?: string
  copyrightId?: string
  albumId?: string
  name?: string
  singer?: string
}

interface RequestHandler {
  (params: { source: string; action: string; info: { type: string; musicInfo: MusicInfo } }): Promise<string> | string
}

const EVENT_NAMES = { request: 'request', inited: 'inited', updateAlert: 'updateAlert' }

let requestHandler: RequestHandler | null = null
let initedSources: Record<string, { name: string; qualitys: string[] }> = {}
let loaded = false

// 音源脚本里的 lx.request：node 回调风格 (err, resp)
function lxRequest(url: string, options: any, callback: (err: any, resp: any) => void) {
  const method = (options?.method || 'GET').toUpperCase()
  const headers = options?.headers || {}
  const timeout = options?.timeout || 10000
  const body = options?.body
  fetch(url, {
    method,
    headers,
    body: method === 'GET' || method === 'HEAD' ? undefined : (typeof body === 'string' ? body : body ? JSON.stringify(body) : undefined),
    signal: AbortSignal.timeout(timeout),
  })
    .then(async (res) => {
      const text = await res.text()
      let parsed: any = text
      try { parsed = JSON.parse(text) } catch { /* 非 json 原样返回 */ }
      callback(null, { statusCode: res.status, body: parsed, headers: Object.fromEntries(res.headers.entries()) })
    })
    .catch((err) => callback(err, null))
}

function loadSource() {
  if (loaded) return
  loaded = true
  const handlers: Record<string, Function> = {}
  const lx = {
    EVENT_NAMES,
    request: lxRequest,
    on(name: string, fn: Function) { handlers[name] = fn },
    send(name: string, payload: any) {
      if (name === EVENT_NAMES.inited && payload?.sources) initedSources = payload.sources
    },
    env: 'desktop',
    version: '2.0.0',
    utils: {},
  }
  ;(globalThis as any).lx = lx
  try {
    const code = readFileSync(SOURCE_FILE(), 'utf8')
    // 音源是普通 script，用 Function 包裹执行
    new Function(code)()
    requestHandler = (handlers[EVENT_NAMES.request] as RequestHandler) || null
  } catch (e) {
    console.error('[lxSource] 加载音源失败:', (e as Error).message)
    requestHandler = null
  }
}

const QUALITY_MAP: Record<Quality, string> = { '128k': '128k', '320k': '320k', flac: 'flac' }

// 取代理直链（音源返回的 url，可能是 302 中转）
export async function getProxyUrl(platform: Platform, musicInfo: MusicInfo, quality: Quality): Promise<string> {
  loadSource()
  if (!requestHandler) throw new Error('音源未就绪')
  const type = QUALITY_MAP[quality] || '320k'
  const url = await requestHandler({ source: platform, action: 'musicUrl', info: { type, musicInfo } })
  if (!url || typeof url !== 'string' || !/^https?:\/\//.test(url)) throw new Error('音源未返回有效地址')
  return url
}

// 取最终真实直链（跟随 302）。失败抛错。
export async function getMusicUrl(platform: Platform, musicInfo: MusicInfo, quality: Quality): Promise<string> {
  const proxyUrl = await getProxyUrl(platform, musicInfo, quality)
  // 跟随重定向，拿到真实 CDN 地址；若代理直接 200 返回音频则用代理地址本身
  const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36'
  const res = await fetch(proxyUrl, { headers: { 'User-Agent': UA }, redirect: 'manual', signal: AbortSignal.timeout(6000) })
  if (res.status >= 300 && res.status < 400) {
    const loc = res.headers.get('location')
    if (loc) return loc
  }
  if (res.status === 200) {
    const ct = res.headers.get('content-type') || ''
    // 代理返回 json 错误（如网易云账号失效）
    if (ct.includes('json') || ct.includes('text/html')) {
      const t = await res.text().catch(() => '')
      throw new Error('音源返回错误: ' + t.slice(0, 120))
    }
    // 代理本身就是音频流
    return proxyUrl
  }
  throw new Error('获取直链失败 status=' + res.status)
}

export function getSources() {
  loadSource()
  return initedSources
}

export type { Platform, Quality, MusicInfo }
