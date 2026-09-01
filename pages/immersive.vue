<!-- pages/immersive.vue —— 沉浸模式：SMTC 遥控监听界面 -->
<template>
  <div class="stage" :class="{ 'flow-open': showFlow }" :style="stageVars">
    <!-- 颜色基底（无封面时的极光）-->
    <div class="aurora" :class="{ dim: !!cover }">
      <span class="mesh"></span>
      <span class="blob b1"></span>
      <span class="blob b2"></span>
      <span class="blob b3"></span>
    </div>
    <!-- 流动专辑氛围背景（Apple Music 风：多层封面缓慢 morph）-->
    <div class="ambient" :class="{ show: !!cover }">
      <div class="amb a1" :style="coverBg"></div>
      <div class="amb a2" :style="coverBg"></div>
      <div class="amb a3" :style="coverBg"></div>
    </div>
    <div class="bg-mask"></div>
    <!-- 渲染质感：胶片噪点 + 暗角 -->
    <div class="grain"></div>
    <div class="vignette"></div>
    <!-- 鼓点脉冲光 -->
    <div class="beatflash"></div>

    <!-- 背景模式切换 -->
    <button class="modebtn" @click="toggleMode" :title="bgMode === 'dynamic' ? '背景跟随音乐' : '背景固定流动'">
      <span class="mi" :class="{ on: bgMode === 'dynamic' }">动感</span>
      <span class="mi" :class="{ on: bgMode === 'calm' }">平淡</span>
    </button>

    <!-- 连接状态 -->
    <div class="conn" :class="connClass">
      <span class="dot"></span>{{ connText }}
    </div>

    <!-- 返回主客户端 -->
    <button class="backbtn" @click="$router.push('/')" title="返回音乐客户端">
      <svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg>
      <span>退出沉浸</span>
    </button>

    <div class="content">
      <!-- 左：正在播放 -->
      <section class="now">
        <div class="art" :class="{ playing: isPlaying }" @click="openFlow" title="点击查看封面墙">
          <img v-if="cover" :src="cover" alt="cover" />
          <div v-else class="art-empty">♪</div>
        </div>

        <div class="meta">
          <h1 class="title">{{ state.title || (state.hasSession ? '未知曲目' : '电脑端暂无播放') }}</h1>
          <h2 class="artist">{{ state.artist || (state.hasSession ? '' : '请在电脑上打开音乐 App 并播放') }}</h2>
          <p v-if="state.album" class="album">{{ state.album }}</p>
        </div>

        <!-- 进度（可拖动跳转）-->
        <div class="progress">
          <div
            class="track"
            :class="{ seeking, disabled: !state.duration }"
            @pointerdown="onSeekDown"
            @pointermove="onSeekMove"
            @pointerup="onSeekUp"
            @pointercancel="onSeekUp"
          >
            <div class="bar" ref="barEl"><div class="fill" :style="{ width: percent + '%' }"></div></div>
          </div>
          <div class="times">
            <span>{{ fmt(shownTime) }}</span>
            <span>{{ fmt(state.duration) }}</span>
          </div>
        </div>

        <!-- 控制 -->
        <div class="controls">
          <button class="ctl" @click="send('prev')" aria-label="上一首">
            <svg viewBox="0 0 24 24"><path d="M6 5v14M9 12l11 7V5z"/></svg>
          </button>
          <button class="ctl main" @click="send('playpause')" :aria-label="isPlaying ? '暂停' : '播放'">
            <svg v-if="isPlaying" viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>
            <svg v-else viewBox="0 0 24 24"><path d="M7 4v16l13-8z"/></svg>
          </button>
          <button class="ctl" @click="send('next')" aria-label="下一首">
            <svg viewBox="0 0 24 24"><path d="M18 5v14M15 12L4 5v14z"/></svg>
          </button>
        </div>
      </section>

      <!-- 右：歌词 -->
      <section class="lyrics" ref="lyricsBox">
        <div class="lyrics-inner" :style="{ transform: `translateY(${lyricOffset}px)` }">
          <template v-if="lyrics.length">
            <p
              v-for="(l, i) in lyrics"
              :key="i"
              ref="lineEls"
              class="line"
              :class="{ active: i === activeLine }"
            >{{ l.text }}</p>
          </template>
          <p v-else class="line placeholder">{{ state.hasSession ? '正在匹配歌词…' : '' }}</p>
        </div>
      </section>
    </div>

    <!-- Cover Flow 封面墙（点击专辑封面打开）-->
    <transition name="flow-fade">
      <div
        v-if="showFlow"
        class="flow"
        @click.self="onBackdrop"
        @wheel.prevent="onWheel"
        @pointerdown="onDown"
        @pointermove="onMove"
        @pointerup="onUp"
        @pointerleave="onUp"
      >
        <button class="flow-close" @click="closeFlow">✕</button>
        <div class="flow-stage">
          <div
            v-for="(t, i) in history"
            :key="t.trackId + '#' + i"
            :class="['flow-cover', { 'is-center': i === flowIndex }]"
            :style="coverStyle(i)"
            @click.stop="onCoverClick(i)"
          >
            <div class="flow-card">
              <img v-if="t.cover" :src="t.cover" draggable="false" alt="" />
              <div v-else class="flow-empty">♪</div>
              <span v-if="i === currentIndex" class="flow-badge">正在播放</span>
            </div>
            <div v-if="t.cover" class="flow-reflect"><img :src="t.cover" draggable="false" alt="" /></div>
          </div>
        </div>
        <div class="flow-meta" v-if="history[flowIndex]">
          <div class="flow-title">{{ history[flowIndex].title }}</div>
          <div class="flow-artist">{{ history[flowIndex].artist }}</div>
        </div>
        <div class="flow-hint">拖动 / 滚轮 / ← → 浏览 · 点击居中封面关闭</div>
      </div>
    </transition>
  </div>
</template>

<script setup>
definePageMeta({ layout: false })

// 数据源 = 当前客户端的播放状态（usePlayer），不再监听系统媒体(SMTC)
const player = usePlayer()

const state = computed(() => {
  const c = player.state.current
  return {
    hasSession: !!c,
    status: player.state.playing ? 'playing' : (c ? 'paused' : 'none'),
    title: c?.name || '',
    artist: c?.artist || '',
    album: c?.album || '',
    position: player.state.position,
    duration: player.state.duration,
    trackId: c ? c.platform + ':' + c.id : '',
  }
})
const cover = computed(() => player.state.current?.cover || '')
const lyrics = computed(() => parseLrc(player.state.lrc))

const isPlaying = computed(() => player.state.playing)

// ===== 背景动效模式：dynamic 跟随音乐 / calm 固定流动 =====
const bgMode = ref('dynamic')
const energy = ref(0)   // 平滑后的音乐能量 0~1
const beat = ref(0)     // 鼓点瞬态 0~1
let rawLevel = 0        // 最新峰值
let levelAvg = 0        // 峰值滑动均值（用于鼓点检测）

let lastBeat = 0
function onLevel(v) {
  if (bgMode.value !== 'dynamic') return
  rawLevel = v
  const now = performance.now()
  const d = v - levelAvg
  // 强拍：明显高于近期均值 + 有一定音量 + 距上次鼓点有间隔（节流，防抖）
  if (d > 0.13 && v > 0.2 && now - lastBeat > 230) {
    beat.value = Math.min(1, d * 2.4)
    lastBeat = now
  }
  levelAvg = levelAvg * 0.9 + v * 0.1
}
function toggleMode() {
  bgMode.value = bgMode.value === 'dynamic' ? 'calm' : 'dynamic'
  if (bgMode.value === 'calm') { energy.value = 0; beat.value = 0 }
  try { localStorage.setItem('bgMode', bgMode.value) } catch {}
}

// ===== 播放队列 -> Cover Flow 封面墙 =====
const history = computed(() => player.state.queue.map((s) => ({
  trackId: s.platform + ':' + s.id, title: s.name, artist: s.artist, cover: s.cover || '',
})))
const currentIndex = computed(() => player.state.index)
const showFlow = ref(false)
const flowPos = ref(0)         // 封面墙位置（小数，支持惯性）
let flowTarget = 0             // 吸附目标下标
let flowVel = 0               // 当前速度
let flowDragging = false
let dragMoved = false
let lastDragX = 0

const flowIndex = computed(() => {
  const n = history.value.length
  if (!n) return 0
  return Math.max(0, Math.min(n - 1, Math.round(flowPos.value)))
})

function openFlow() {
  if (!history.value.length) return
  const i = currentIndex.value >= 0 ? currentIndex.value : 0
  flowPos.value = i; flowTarget = i; flowVel = 0
  showFlow.value = true
}
function closeFlow() { showFlow.value = false }
function flowStep(d) {
  const n = history.value.length
  if (!n) return
  flowVel = 0
  flowTarget = Math.max(0, Math.min(n - 1, Math.round(flowTarget) + d))
}
function onCoverClick(i) {
  if (dragMoved) return
  if (i === flowIndex.value) {
    // 点击居中封面：若不是当前播放曲则切到它，否则关闭
    if (i !== currentIndex.value && player.state.queue[i]) player.playList(player.state.queue, i)
    else closeFlow()
  } else { flowVel = 0; flowTarget = i }
}
function onBackdrop() { if (!dragMoved) closeFlow() }

// 惯性物理：拖拽放手后按速度滑行并吸附到最近封面
function stepFlowPhysics() {
  if (!showFlow.value || flowDragging) return
  const n = history.value.length
  if (!n) return
  const maxP = n - 1
  if (Math.abs(flowVel) > 0.0015) {
    flowPos.value += flowVel
    flowVel *= 0.90
    if (flowPos.value < 0) { flowPos.value = 0; flowVel = 0 }
    else if (flowPos.value > maxP) { flowPos.value = maxP; flowVel = 0 }
    if (Math.abs(flowVel) <= 0.0015) { flowVel = 0; flowTarget = Math.min(maxP, Math.max(0, Math.round(flowPos.value))) }
  } else if (Math.abs(flowTarget - flowPos.value) > 0.001) {
    flowPos.value += (flowTarget - flowPos.value) * 0.2
    if (Math.abs(flowTarget - flowPos.value) < 0.001) flowPos.value = flowTarget
  }
}

// 每个封面的 3D 位置（经典 Cover Flow，单位 vh 让其随高度等比缩放）
function coverStyle(i) {
  const o = i - flowPos.value
  const abs = Math.abs(o)
  if (abs > 5) return { opacity: 0, pointerEvents: 'none', transform: `translateX(${o * 30}vh)` }
  const sign = o < 0 ? -1 : 1
  const x = o === 0 ? 0 : o * 20 + sign * 8
  const rot = -Math.max(-1, Math.min(1, o)) * 52
  const scale = 1 - Math.min(abs, 1) * 0.18
  const tz = o === 0 ? 60 : -abs * 60
  return {
    transform: `translateX(${x}vh) translateZ(${tz}px) rotateY(${rot}deg) scale(${scale})`,
    zIndex: 100 - Math.round(abs),
    opacity: abs > 4 ? 0.25 : 1,
  }
}

// 指针拖拽（带惯性）/ 滚轮 / 键盘
function onDown(e) { flowDragging = true; lastDragX = e.clientX; flowVel = 0; dragMoved = false }
function onMove(e) {
  if (!flowDragging) return
  const n = history.value.length
  const dx = e.clientX - lastDragX
  lastDragX = e.clientX
  if (Math.abs(dx) > 2) dragMoved = true
  const delta = -dx / 200           // 约 200px 滑过一张封面
  flowPos.value = Math.max(0, Math.min(n - 1, flowPos.value + delta))
  flowVel = delta
}
function onUp() {
  if (!flowDragging) return
  flowDragging = false
  flowVel = Math.max(-1.2, Math.min(1.2, flowVel * 3)) // 放手甩动
}
function onWheel(e) { flowVel = 0; flowStep((e.deltaY + e.deltaX) > 0 ? 1 : -1) }
function onKey(e) {
  if (!showFlow.value) return
  if (e.key === 'Escape') closeFlow()
  else if (e.key === 'ArrowLeft') flowStep(-1)
  else if (e.key === 'ArrowRight') flowStep(1)
}

// ---- 封面主色 -> 背景极光 tint ----
const tint = ref(['#3a3f55', '#1f2433', '#4a3550'])
const tintVars = computed(() => ({
  '--t1': tint.value[0],
  '--t2': tint.value[1],
  '--t3': tint.value[2],
}))
const coverBg = computed(() => ({ backgroundImage: cover.value ? `url(${cover.value})` : 'none' }))
const stageVars = computed(() => ({
  ...tintVars.value,
  '--energy': energy.value.toFixed(3),
  '--beat': beat.value.toFixed(3),
}))

function extractPalette(src) {
  if (!src) { tint.value = ['#3a3f55', '#1f2433', '#4a3550']; return }
  const img = new Image()
  img.crossOrigin = 'anonymous'
  img.onload = () => {
    try {
      const n = 16
      const c = document.createElement('canvas')
      c.width = n; c.height = n
      const ctx = c.getContext('2d')
      ctx.drawImage(img, 0, 0, n, n)
      const d = ctx.getImageData(0, 0, n, n).data
      const px = []
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i], g = d[i + 1], b = d[i + 2]
        const mx = Math.max(r, g, b), mn = Math.min(r, g, b)
        const sat = mx === 0 ? 0 : (mx - mn) / mx
        px.push({ r, g, b, sat, lum: 0.299 * r + 0.587 * g + 0.114 * b })
      }
      // 主色：饱和度高且不过暗的；副色：整体平均；点缀：最亮的
      const vivid = [...px].sort((a, b) => (b.sat * (b.lum + 30)) - (a.sat * (a.lum + 30)))[0]
      const bright = [...px].sort((a, b) => b.lum - a.lum)[0]
      const avg = px.reduce((o, p) => ({ r: o.r + p.r, g: o.g + p.g, b: o.b + p.b }), { r: 0, g: 0, b: 0 })
      const k = px.length
      const rgb = (p) => `rgb(${p.r | 0},${p.g | 0},${p.b | 0})`
      tint.value = [
        rgb(vivid),
        rgb({ r: avg.r / k, g: avg.g / k, b: avg.b / k }),
        rgb(bright),
      ]
    } catch { /* 跨域污染等，忽略 */ }
  }
  img.src = src
}

watch(cover, (v) => extractPalette(v))

// ---- 进度本地插值 ----
const displayTime = ref(0)
let basePos = 0
let baseClock = 0
let raf = 0

function syncClock() {
  basePos = state.value.position || 0
  baseClock = performance.now()
}
function tick() {
  if (isPlaying.value) {
    let t = basePos + (performance.now() - baseClock)
    if (state.value.duration && t > state.value.duration) t = state.value.duration
    displayTime.value = t
  } else {
    displayTime.value = state.value.position || 0
  }
  stepFlowPhysics()
  // 背景能量/鼓点平滑：快起慢落包络，平滑呼吸而非抖动
  if (bgMode.value === 'dynamic') {
    const k = rawLevel > energy.value ? 0.10 : 0.045
    energy.value += (rawLevel - energy.value) * k
    beat.value *= 0.85
    if (beat.value < 0.003) beat.value = 0
  }
  raf = requestAnimationFrame(tick)
}

// ---- 进度条拖动跳转 ----
const barEl = ref(null)
const seeking = ref(false)
const seekFrac = ref(0)

const percent = computed(() => {
  if (seeking.value) return seekFrac.value * 100
  const d = state.value.duration
  if (!d) return 0
  return Math.min(100, (displayTime.value / d) * 100)
})
// 拖动时左侧时间显示拖到的位置
const shownTime = computed(() => seeking.value ? seekFrac.value * (state.value.duration || 0) : displayTime.value)

function fracFromEvent(e) {
  const el = barEl.value
  if (!el) return 0
  const rect = el.getBoundingClientRect()
  return Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
}
function onSeekDown(e) {
  if (!state.value.duration) return
  seeking.value = true
  seekFrac.value = fracFromEvent(e)
  try { e.currentTarget.setPointerCapture(e.pointerId) } catch {}
}
function onSeekMove(e) {
  if (!seeking.value) return
  seekFrac.value = fracFromEvent(e)
}
function onSeekUp() {
  if (!seeking.value) return
  seeking.value = false
  const pos = Math.round(seekFrac.value * (state.value.duration || 0))
  send('seek', { position: pos })
  // 本地立刻对齐，进度条跟手不回跳
  basePos = pos
  baseClock = performance.now()
  displayTime.value = pos
}

const fmt = (ms) => {
  if (!ms || ms < 0) return '0:00'
  const s = Math.floor(ms / 1000)
  return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`
}

// ---- 歌词同步 ----
const activeLine = computed(() => {
  if (!lyrics.value.length) return -1
  const t = displayTime.value
  let idx = 0
  for (let i = 0; i < lyrics.value.length; i++) {
    if (lyrics.value[i].time <= t) idx = i
    else break
  }
  return idx
})

const lyricsBox = ref(null)
const lineEls = ref([])
const lyricOffset = ref(0)

watch(activeLine, (i) => {
  if (i < 0 || !lyricsBox.value || !lineEls.value[i]) return
  const box = lyricsBox.value.clientHeight
  const el = lineEls.value[i]
  lyricOffset.value = box / 2 - el.offsetTop - el.clientHeight / 2
})

function parseLrc(raw) {
  if (!raw) return []
  const out = []
  const re = /\[(\d{1,2}):(\d{2})(?:[.:](\d{2,3}))?\]/g
  for (const line of raw.split('\n')) {
    const text = line.replace(re, '').trim()
    let m
    re.lastIndex = 0
    const stamps = []
    while ((m = re.exec(line)) !== null) {
      const min = +m[1], sec = +m[2]
      const frac = m[3] ? (m[3].length === 2 ? +m[3] * 10 : +m[3]) : 0
      stamps.push(min * 60000 + sec * 1000 + frac)
    }
    if (stamps.length && text) for (const t of stamps) out.push({ time: t, text })
  }
  return out.sort((a, b) => a.time - b.time)
}

// ---- 控制 & 状态指示（直接驱动客户端播放器）----
const connText = computed(() => isPlaying.value ? '正在播放' : (state.value.hasSession ? '已暂停' : '客户端未在播放'))
const connClass = computed(() => isPlaying.value ? 'open' : (state.value.hasSession ? 'connecting' : 'closed'))

function send(action, extra) {
  if (action === 'playpause') player.toggle()
  else if (action === 'next') player.next()
  else if (action === 'prev') player.prev()
  else if (action === 'seek' && extra) player.seek(extra.position)
}

// 客户端进度变化 -> 重置本地插值基准
watch(() => player.state.position, syncClock)
// 换歌/歌词更新 -> 复位歌词滚动
watch(lyrics, () => { lyricOffset.value = 0 })
// 客户端频谱能量 -> 驱动动感背景（替代原 SMTC 音量峰值）
watch(() => player.state.level, (v) => onLevel(v))

onMounted(() => {
  try { const m = localStorage.getItem('bgMode'); if (m === 'calm' || m === 'dynamic') bgMode.value = m } catch {}
  syncClock()
  raf = requestAnimationFrame(tick)
  window.addEventListener('keydown', onKey)
})
onUnmounted(() => {
  cancelAnimationFrame(raf)
  window.removeEventListener('keydown', onKey)
})
</script>

<style scoped>
* { box-sizing: border-box; }

.stage {
  position: fixed;
  inset: 0;
  overflow: hidden;
  color: #fff;
  background: #0a0b10;
  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", "Microsoft YaHei", sans-serif;
  user-select: none;
  -webkit-user-select: none;
}

/* 极光：三个柔光球缓慢漂移 */
.aurora { position: absolute; inset: 0; overflow: hidden; }
.blob {
  position: absolute;
  width: 60vmax; height: 60vmax;
  border-radius: 50%;
  filter: blur(70px);
  opacity: 0.55;
  mix-blend-mode: screen;
  transition: background 1.2s ease;
}
.b1 { background: var(--t1); top: -15%; left: -10%; animation: drift1 18s ease-in-out infinite; }
.b2 { background: var(--t2); bottom: -20%; right: -10%; animation: drift2 22s ease-in-out infinite; }
.b3 { background: var(--t3); top: 25%; left: 35%; animation: drift3 26s ease-in-out infinite; opacity: 0.4; }

@keyframes drift1 {
  0%,100% { transform: translate(0,0) scale(1); }
  50%     { transform: translate(12vw, 10vh) scale(1.25); }
}
@keyframes drift2 {
  0%,100% { transform: translate(0,0) scale(1.1); }
  50%     { transform: translate(-14vw, -8vh) scale(0.85); }
}
@keyframes drift3 {
  0%,100% { transform: translate(0,0) scale(0.9); }
  33%     { transform: translate(-10vw, 12vh) scale(1.2); }
  66%     { transform: translate(10vw, -10vh) scale(1); }
}

/* 旋转的锥形光晕：液态流光的渲染感 */
.mesh {
  position: absolute;
  top: 50%; left: 50%;
  width: 170vmax; height: 170vmax;
  margin: -85vmax 0 0 -85vmax;
  background: conic-gradient(from 0deg, var(--t1), var(--t3), var(--t2), var(--t1), var(--t3), var(--t1));
  filter: blur(90px) saturate(1.7);
  opacity: 0.55;
  mix-blend-mode: screen;
  animation: spin 38s linear infinite;
  transition: background 1.2s ease;
}
@keyframes spin { to { transform: rotate(360deg); } }

/* 胶片噪点颗粒：增强“渲染”质感 */
.grain {
  position: absolute;
  inset: -120%;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
  opacity: 0.05;
  mix-blend-mode: overlay;
  pointer-events: none;
  animation: grainmove 5s steps(6) infinite;
}
@keyframes grainmove {
  0%   { transform: translate(0,0); }
  20%  { transform: translate(-4%, 3%); }
  40%  { transform: translate(3%, -4%); }
  60%  { transform: translate(-3%, -3%); }
  80%  { transform: translate(4%, 4%); }
  100% { transform: translate(0,0); }
}

/* 暗角 */
.vignette {
  position: absolute;
  inset: 0;
  background: radial-gradient(ellipse at center, transparent 45%, rgba(0,0,0,0.55) 100%);
  pointer-events: none;
}

/* 鼓点脉冲光（动感模式）*/
.beatflash {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: radial-gradient(circle at 50% 56%, rgba(255,255,255,0.1), transparent 58%);
  opacity: calc(var(--beat, 0) * 0.6);
  mix-blend-mode: screen;
}

/* 背景模式切换按钮 */
.modebtn {
  position: absolute;
  top: 18px; left: 20px;
  z-index: 5;
  display: flex; gap: 2px;
  padding: 3px;
  border: none; border-radius: 18px;
  background: rgba(255,255,255,0.1);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  cursor: pointer;
  transform: scale(calc(1 + var(--beat, 0) * 0.05));
  transition: transform 0.12s ease;
}
.modebtn .mi {
  font-size: 12px;
  color: rgba(255,255,255,0.6);
  padding: 5px 13px;
  border-radius: 15px;
  transition: background 0.25s, color 0.25s;
}
.modebtn .mi.on { background: rgba(255,255,255,0.92); color: #111; font-weight: 600; }

/* 有封面时颜色基底也参与流动，氛围更浓 */
.aurora.dim { opacity: 0.7; transition: opacity 1.1s ease; }

/* 流动专辑氛围：多层封面旋转/缩放/漂移，营造 Apple Music 浓郁流动背景 */
.ambient {
  position: absolute; inset: 0; overflow: hidden;
  opacity: 0;
  transition: opacity 1.1s ease;
  /* 动感模式下随能量轻微呼吸（仅 transform，GPU 合成，不触发重栅格化）；
     calm 模式 energy/beat 恒为 0，scale(1)，与原效果一致 */
  transform: scale(calc(1 + var(--energy, 0) * 0.09 + var(--beat, 0) * 0.025));
  will-change: transform;
  backface-visibility: hidden;
}
.ambient.show { opacity: 1; }
.amb {
  position: absolute;
  inset: -40%;
  background-size: cover;
  background-position: center;
  filter: blur(70px) saturate(2.4) brightness(0.82) contrast(1.1);
  transform-origin: center;
  will-change: transform;
}
.amb.a1 { opacity: 0.75; animation: flow1 22s ease-in-out infinite; }
.amb.a2 { opacity: 0.6; mix-blend-mode: screen; animation: flow2 30s ease-in-out infinite; }
.amb.a3 { opacity: 0.55; mix-blend-mode: screen; animation: flow3 38s ease-in-out infinite; }
@keyframes flow1 {
  0%,100% { transform: rotate(0deg) scale(1.3) translate(0,0); }
  50%     { transform: rotate(28deg) scale(1.8) translate(8%, -7%); }
}
@keyframes flow2 {
  0%,100% { transform: rotate(0deg) scale(1.6) translate(0,0); }
  50%     { transform: rotate(-32deg) scale(1.25) translate(-9%, 9%); }
}
@keyframes flow3 {
  0%,100% { transform: rotate(0deg) scale(1.4) translate(0,0); }
  33%     { transform: rotate(20deg) scale(1.75) translate(9%, 7%); }
  66%     { transform: rotate(-18deg) scale(1.45) translate(-8%, -9%); }
}

.bg-mask {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(135% 115% at 28% 38%, rgba(8,9,14,0) 0%, rgba(6,7,11,0.55) 95%),
    linear-gradient(180deg, rgba(6,7,11,0.08), rgba(6,7,11,0.4));
}

.conn {
  position: absolute;
  top: 18px; right: 20px;
  z-index: 5;
  font-size: 13px;
  display: flex; align-items: center; gap: 7px;
  padding: 6px 12px;
  border-radius: 20px;
  background: rgba(255,255,255,0.1);
  backdrop-filter: blur(10px);
  color: rgba(255,255,255,0.85);
}
.backbtn {
  position: absolute;
  top: 18px; right: 20px;
  z-index: 6;
  transform: translateY(40px);
  display: flex; align-items: center; gap: 6px;
  padding: 6px 13px 6px 9px;
  border: none; border-radius: 20px;
  background: rgba(255,255,255,0.1);
  -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px);
  color: rgba(255,255,255,0.85); font-size: 13px;
  cursor: pointer; transition: background 0.2s;
}
.backbtn:hover { background: rgba(255,255,255,0.18); }
.backbtn svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
.conn .dot { width: 7px; height: 7px; border-radius: 50%; background: #888; }
.conn.open .dot { background: #34d399; box-shadow: 0 0 8px #34d399; }
.conn.connecting .dot { background: #fbbf24; }
.conn.closed .dot { background: #f87171; }

.content {
  position: relative;
  z-index: 2;
  height: 100%;
  display: flex;
  gap: 3vw;
  padding: 5vh 5vw;
  align-items: center;
}

/* 正在播放：左侧占 32%，内边距让封面/进度/按钮留出边距、不顶满整列 */
.now {
  flex: 0 0 calc(32% - 1.5vw);
  min-width: 0;
  max-width: 620px;
  padding: 0 1%;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.art {
  width: 100%;
  aspect-ratio: 1;
  border-radius: 18px;
  overflow: hidden;
  box-shadow: 0 30px 60px rgba(0,0,0,0.5), 0 10px 24px rgba(0,0,0,0.35);
  transition: transform 0.6s cubic-bezier(0.2,0.8,0.2,1), box-shadow 0.6s ease;
  transform: scale(0.97);
  background: rgba(255,255,255,0.06);
}
.art.playing { transform: scale(1); box-shadow: 0 40px 84px rgba(0,0,0,0.55), 0 12px 30px rgba(0,0,0,0.4); }
.art img { width: 100%; height: 100%; object-fit: cover; }
.art-empty { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; font-size: clamp(48px, 9vh, 72px); color: rgba(255,255,255,0.25); }

.meta { text-align: center; margin: clamp(18px, 3.2vh, 32px) 0 clamp(16px, 2.6vh, 26px); width: 100%; }
.title {
  font-size: clamp(22px, 1.7vw, 30px); font-weight: 700; margin: 0;
  letter-spacing: -0.01em;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  text-shadow: 0 1px 20px rgba(0,0,0,0.25);
}
.artist {
  font-size: clamp(15px, 1.15vw, 20px); font-weight: 500;
  color: rgba(255,255,255,0.62); margin: 9px 0 0;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.album { font-size: 12.5px; color: rgba(255,255,255,0.38); margin: 5px 0 0; }

/* 进度条 */
.progress { width: 100%; padding: 5px 0; }
.track { padding: 9px 0; cursor: pointer; touch-action: none; }
.track.disabled { cursor: default; }
.bar {
  height: 6px; border-radius: 99px; position: relative;
  background: rgba(255,255,255,0.15);
  box-shadow: inset 0 1px 1.5px rgba(0,0,0,0.25);
  transition: height 0.2s ease;
}
.fill {
  height: 100%; border-radius: 99px; position: relative;
  background: linear-gradient(90deg, rgba(255,255,255,0.82), #fff);
  box-shadow: 0 0 12px rgba(255,255,255,0.4);
  transition: width 0.12s linear;
}
.fill::after {
  content: ''; position: absolute; right: -6px; top: 50%;
  width: 14px; height: 14px; border-radius: 50%; background: #fff;
  transform: translateY(-50%);
  box-shadow: 0 2px 7px rgba(0,0,0,0.45), 0 0 0 0.5px rgba(0,0,0,0.05);
  transition: transform 0.2s ease;
}
.track:hover .bar, .track.seeking .bar { height: 9px; }
.track:hover .fill::after, .track.seeking .fill::after { transform: translateY(-50%) scale(1.25); }
/* 拖动时关闭填充过渡，跟手不延迟 */
.track.seeking .fill { transition: none; }
.track.disabled { pointer-events: none; }
.times {
  display: flex; justify-content: space-between;
  font-size: 12px; color: rgba(255,255,255,0.5);
  margin-top: 12px; font-variant-numeric: tabular-nums; letter-spacing: 0.02em;
}

/* 控制按钮 */
.controls {
  display: flex; align-items: center; justify-content: center;
  gap: clamp(26px, 2.4vw, 46px);
  margin-top: clamp(22px, 3.6vh, 36px);
}
.ctl {
  cursor: pointer; padding: 0;
  width: clamp(56px, 4.2vw, 66px); height: clamp(56px, 4.2vw, 66px); border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  color: rgba(255,255,255,0.9);
  background: rgba(255,255,255,0.07);
  border: 1px solid rgba(255,255,255,0.1);
  box-shadow: 0 4px 14px rgba(0,0,0,0.18);
  -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px);
  transition: transform 0.15s, background 0.2s, box-shadow 0.2s, color 0.2s;
}
.ctl svg { width: 26px; height: 26px; fill: currentColor; }
.ctl:hover { background: rgba(255,255,255,0.16); color: #fff; box-shadow: 0 6px 18px rgba(0,0,0,0.22); }
.ctl:active { transform: scale(0.9); }
.ctl.main {
  width: clamp(80px, 6vw, 94px); height: clamp(80px, 6vw, 94px);
  border: none;
  background: radial-gradient(circle at 50% 32%, #ffffff, #e9ebef);
  color: #0c0c0e;
  box-shadow: 0 12px 30px rgba(0,0,0,0.45), inset 0 1px 2px rgba(255,255,255,0.95), inset 0 -3px 7px rgba(0,0,0,0.08);
  transform: scale(calc(1 + var(--beat, 0) * 0.06));
}
.ctl.main:hover { background: radial-gradient(circle at 50% 32%, #ffffff, #eef0f3); }
.ctl.main:active { opacity: 0.9; }
.ctl.main svg { width: clamp(34px, 2.6vw, 40px); height: clamp(34px, 2.6vw, 40px); }

/* 歌词：右侧占 68% */
.lyrics {
  flex: 0 0 calc(68% - 1.5vw);
  min-width: 0;
  height: 100%;
  position: relative;
  overflow: hidden;
  -webkit-mask-image: linear-gradient(transparent, #000 16%, #000 84%, transparent);
  mask-image: linear-gradient(transparent, #000 16%, #000 84%, transparent);
}
.lyrics-inner {
  position: absolute;
  top: 0; left: 0; right: 0;
  padding: 0 2vw;
  transition: transform 0.55s cubic-bezier(0.22,1,0.36,1);
}
.line {
  font-size: clamp(22px, 2.5vw, 34px);
  font-weight: 700;
  line-height: 1.34;
  margin: 0.62em 0;
  letter-spacing: -0.01em;
  color: rgba(255,255,255,0.26);
  transition: color 0.45s, transform 0.45s cubic-bezier(0.22,1,0.36,1), filter 0.45s;
  filter: blur(0.5px);
  transform-origin: left center;
}
.line.active {
  color: #fff;
  filter: blur(0);
  transform: scale(calc(1.06 + var(--energy, 0) * 0.05));
  text-shadow: 0 2px 24px rgba(0,0,0,0.28);
}
.line.placeholder { color: rgba(255,255,255,0.4); font-weight: 500; transform: none; }

/* ===== Cover Flow 封面墙 ===== */
.flow {
  position: absolute;
  inset: 0;
  z-index: 50;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: rgba(4, 5, 9, 0.8);
  backdrop-filter: blur(34px) saturate(1.2);
  -webkit-backdrop-filter: blur(34px) saturate(1.2);
  cursor: grab;
  touch-action: none;
}
.flow:active { cursor: grabbing; }

/* 封面墙打开时，底层内容后退淡出，增强层次 */
.content, .aurora {
  transition: transform 0.5s cubic-bezier(0.2, 0.7, 0.2, 1), opacity 0.5s, filter 0.5s;
}
.stage.flow-open .content { transform: scale(0.94); opacity: 0.35; filter: blur(2px); }
.stage.flow-open .ambient { opacity: 0.4; }
.stage.flow-open .aurora { opacity: 0.4; }
.flow:active { cursor: grabbing; }

.flow-stage {
  position: relative;
  width: 100%;
  height: 50vh;
  perspective: 1500px;
  transform-style: preserve-3d;
}
.flow-cover {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 42vh;
  height: 42vh;
  margin: -21vh 0 0 -21vh;
  transition: transform 0.5s cubic-bezier(0.2, 0.7, 0.2, 1), opacity 0.45s;
  transform-style: preserve-3d;
  cursor: pointer;
  will-change: transform;
}
.flow-card {
  position: relative;
  width: 100%; height: 100%;
  border-radius: 14px;
  overflow: hidden;
  background: rgba(255, 255, 255, 0.05);
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.6);
}
.flow-card img { width: 100%; height: 100%; object-fit: cover; -webkit-user-drag: none; display: block; }
/* 高光扫过：仅居中封面 */
.flow-card::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(115deg, transparent 35%, rgba(255,255,255,0.22) 47%, rgba(255,255,255,0.5) 50%, rgba(255,255,255,0.22) 53%, transparent 65%);
  transform: translateX(-130%);
  opacity: 0;
  pointer-events: none;
}
.flow-cover.is-center .flow-card::after {
  opacity: 1;
  animation: sweep 3.4s ease-in-out 0.4s infinite;
}
@keyframes sweep {
  0%      { transform: translateX(-130%); }
  55%,100% { transform: translateX(130%); }
}
.flow-empty {
  width: 100%; height: 100%;
  display: flex; align-items: center; justify-content: center;
  font-size: 72px; color: rgba(255, 255, 255, 0.2);
}
/* 水面倒影 */
.flow-reflect {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  width: 100%;
  height: 55%;
  overflow: hidden;
  border-radius: 0 0 14px 14px;
  pointer-events: none;
  -webkit-mask-image: linear-gradient(to bottom, rgba(0, 0, 0, 0.45), transparent 78%);
  mask-image: linear-gradient(to bottom, rgba(0, 0, 0, 0.45), transparent 78%);
}
.flow-reflect img {
  width: 100%; height: 42vh;
  object-fit: cover; display: block;
  transform: scaleY(-1);
  transform-origin: top;
  -webkit-user-drag: none;
}
.flow-badge {
  position: absolute;
  left: 12px; bottom: 12px;
  font-size: 12px;
  padding: 4px 10px;
  border-radius: 12px;
  background: rgba(0, 0, 0, 0.45);
  backdrop-filter: blur(6px);
  color: #fff;
}

.flow-meta { text-align: center; margin-top: 3vh; }
.flow-title { font-size: clamp(20px, 2.4vw, 30px); font-weight: 700; color: #fff; }
.flow-artist { font-size: clamp(14px, 1.6vw, 18px); color: rgba(255, 255, 255, 0.6); margin-top: 6px; }
.flow-hint { position: absolute; bottom: 24px; font-size: 12px; color: rgba(255, 255, 255, 0.35); }

.flow-close {
  position: absolute;
  top: 18px; right: 20px;
  width: 40px; height: 40px;
  border: none; border-radius: 50%;
  background: rgba(255, 255, 255, 0.1);
  color: #fff; font-size: 18px;
  cursor: pointer;
  display: flex; align-items: center; justify-content: center;
}
.flow-close:active { transform: scale(0.9); }

.flow-fade-enter-active, .flow-fade-leave-active { transition: opacity 0.35s ease; }
.flow-fade-enter-from, .flow-fade-leave-to { opacity: 0; }

.art { cursor: pointer; }

/* 竖屏手机：上下堆叠 */
@media (max-aspect-ratio: 1/1) {
  .content { flex-direction: column; padding: 4vh 6vw; gap: 2vh; align-items: center; }
  .now { flex: none; width: min(64vw, 300px); max-width: none; }
  .lyrics { width: 100%; }
  .meta { margin: 18px 0 14px; }
  .controls { margin-top: 22px; }
}
</style>
