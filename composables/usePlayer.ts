// composables/usePlayer.ts —— 全局播放引擎：单例 <audio> + 队列 + 进度 + 频谱
import type { Song } from '~/types'

export type Quality = '128k' | '320k' | 'flac'

interface PlayerState {
  queue: Song[]
  index: number
  playing: boolean
  current: Song | null
  position: number   // ms
  duration: number   // ms
  quality: Quality
  loading: boolean
  error: string
  lrc: string
  level: number      // 频谱能量 0~1（驱动可视化）
  mode: 'list' | 'single' | 'shuffle'
  volume: number
}

const state = reactive<PlayerState>({
  queue: [],
  index: -1,
  playing: false,
  current: null,
  position: 0,
  duration: 0,
  quality: '320k',
  loading: false,
  error: '',
  lrc: '',
  level: 0,
  mode: 'list',
  volume: 1,
})

let audio: HTMLAudioElement | null = null
let analyser: AnalyserNode | null = null
let audioCtx: AudioContext | null = null
let freqData: Uint8Array | null = null
let raf = 0
let reqToken = 0

function proxyUrl(song: Song, quality: Quality) {
  const t = encodeURIComponent(song.name || '')
  const a = encodeURIComponent(song.artist || '')
  return `/api/proxy?platform=${song.platform}&id=${encodeURIComponent(song.id)}&quality=${quality}&title=${t}&artist=${a}`
}

function ensureAudio() {
  if (audio || !import.meta.client) return
  audio = new Audio()
  audio.preload = 'auto'
  audio.crossOrigin = 'anonymous'
  audio.volume = state.volume
  audio.addEventListener('timeupdate', () => {
    state.position = (audio!.currentTime || 0) * 1000
  })
  audio.addEventListener('durationchange', () => {
    state.duration = (audio!.duration || 0) * 1000
  })
  audio.addEventListener('play', () => { state.playing = true; pumpLevel() })
  audio.addEventListener('pause', () => { state.playing = false })
  audio.addEventListener('ended', () => { next() })
  audio.addEventListener('waiting', () => { state.loading = true })
  audio.addEventListener('playing', () => { state.loading = false })
  audio.addEventListener('error', () => {
    state.loading = false
    state.error = '播放失败，尝试下一首'
  })
}

function setupSpectrum() {
  if (!import.meta.client || analyser || !audio) return
  try {
    const Ctx = window.AudioContext || (window as any).webkitAudioContext
    audioCtx = new Ctx()
    const src = audioCtx.createMediaElementSource(audio)
    analyser = audioCtx.createAnalyser()
    analyser.fftSize = 256
    src.connect(analyser)
    analyser.connect(audioCtx.destination)
    freqData = new Uint8Array(analyser.frequencyBinCount)
  } catch { /* 老内核不支持 WebAudio，降级无频谱 */ }
}

function pumpLevel() {
  if (raf) cancelAnimationFrame(raf)
  const loop = () => {
    if (analyser && freqData) {
      analyser.getByteFrequencyData(freqData)
      // 取低中频均值作为能量
      let sum = 0
      const n = Math.min(freqData.length, 48)
      for (let i = 0; i < n; i++) sum += freqData[i]
      state.level = state.level * 0.7 + (sum / n / 255) * 0.3
    }
    if (state.playing) raf = requestAnimationFrame(loop)
    else state.level = 0
  }
  raf = requestAnimationFrame(loop)
}

export function getSpectrum(): Uint8Array | null {
  if (analyser && freqData) { analyser.getByteFrequencyData(freqData); return freqData }
  return null
}

async function loadLyric(song: Song) {
  state.lrc = ''
  try {
    const r: any = await $fetch('/api/lyric', { query: { platform: song.platform, id: song.id, title: song.name, artist: song.artist } })
    state.lrc = r?.lrc || ''
  } catch { state.lrc = '' }
}

async function playSong(song: Song) {
  ensureAudio()
  if (!audio) return
  state.current = song
  state.error = ''
  state.loading = true
  state.position = 0
  state.duration = song.duration || 0
  try { useLibrary().pushRecent(song) } catch { /* SSR/无 localStorage 时忽略 */ }
  const token = ++reqToken
  // 网易云播放不可用，提示并尝试改用 QQ 同名（交给后端会直接 502，这里给用户提示）
  audio.src = proxyUrl(song, state.quality)
  try {
    if (audioCtx && audioCtx.state === 'suspended') await audioCtx.resume()
    await audio.play()
    if (token !== reqToken) return
    setupSpectrum()
  } catch (e) {
    if (token !== reqToken) return
    state.loading = false
    state.error = '无法播放（音源暂不可用，已尝试跨平台兜底仍失败）'
  }
  loadLyric(song)
}

function playList(songs: Song[], start = 0) {
  state.queue = songs.slice()
  state.index = start
  if (songs[start]) playSong(songs[start])
}

function playNow(song: Song) {
  // 插入并立即播放
  const exist = state.queue.findIndex((s) => s.platform === song.platform && s.id === song.id)
  if (exist >= 0) { state.index = exist }
  else { state.queue.splice(state.index + 1, 0, song); state.index = state.index + 1 }
  playSong(song)
}

function addToQueue(song: Song) {
  if (state.queue.some((s) => s.platform === song.platform && s.id === song.id)) return
  state.queue.push(song)
  if (state.index < 0) { state.index = 0; playSong(song) }
}

function toggle() {
  ensureAudio()
  if (!audio || !state.current) return
  if (state.playing) audio.pause()
  else { audio.play().catch(() => {}); if (audioCtx?.state === 'suspended') audioCtx.resume() }
}

function next() {
  if (!state.queue.length) return
  let i = state.index
  if (state.mode === 'single') { playSong(state.queue[i]); return }
  if (state.mode === 'shuffle') i = Math.floor(Math.random() * state.queue.length)
  else i = (state.index + 1) % state.queue.length
  state.index = i
  playSong(state.queue[i])
}

function prev() {
  if (!state.queue.length) return
  const i = (state.index - 1 + state.queue.length) % state.queue.length
  state.index = i
  playSong(state.queue[i])
}

function seek(ms: number) {
  if (!audio) return
  audio.currentTime = ms / 1000
  state.position = ms
}

function setQuality(q: Quality) {
  state.quality = q
  try { localStorage.setItem('quality', q) } catch { /* ignore */ }
  // 切音质后重载当前曲（保持进度）
  if (state.current && audio) {
    const pos = state.position
    audio.src = proxyUrl(state.current, q)
    audio.currentTime = pos / 1000
    if (state.playing) audio.play().catch(() => {})
  }
}

function cycleMode() {
  state.mode = state.mode === 'list' ? 'single' : state.mode === 'single' ? 'shuffle' : 'list'
}

function setVolume(v: number) {
  state.volume = v
  if (audio) audio.volume = v
}

function removeFromQueue(i: number) {
  if (i < 0 || i >= state.queue.length) return
  state.queue.splice(i, 1)
  if (i < state.index) state.index--
  else if (i === state.index) {
    if (state.index >= state.queue.length) state.index = state.queue.length - 1
    if (state.queue[state.index]) playSong(state.queue[state.index])
    else { state.current = null; if (audio) audio.pause() }
  }
}

export function usePlayer() {
  return {
    state,
    playList,
    playNow,
    addToQueue,
    toggle,
    next,
    prev,
    seek,
    setQuality,
    cycleMode,
    setVolume,
    removeFromQueue,
    initQuality() {
      try {
        const q = localStorage.getItem('quality')
        if (q === '128k' || q === '320k' || q === 'flac') state.quality = q
      } catch { /* ignore */ }
    },
  }
}
