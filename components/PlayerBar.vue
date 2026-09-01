<template>
  <div class="playerbar">
    <!-- 左：当前曲目 -->
    <div class="pb-now">
      <div class="pb-cover" @click="goLyric">
        <img v-if="cur && cur.cover" :src="cur.cover" alt="" />
        <div v-else class="pb-cover-empty">♪</div>
      </div>
      <div class="pb-meta" v-if="cur">
        <div class="pb-title" @click="goLyric">{{ cur.name }}</div>
        <div class="pb-artist">{{ cur.artist }}</div>
      </div>
      <div class="pb-meta" v-else>
        <div class="pb-title dim">未在播放</div>
        <div class="pb-artist">搜索一首歌开始</div>
      </div>
      <LikeButton v-if="cur" :song="cur" class="pb-like" />
    </div>

    <!-- 中：控制 + 进度 -->
    <div class="pb-center">
      <div class="pb-controls">
        <button class="pbtn" :class="{ on: state.mode === 'shuffle' }" @click="cycleMode" :title="modeLabel">
          <span v-if="state.mode === 'single'">🔂</span>
          <span v-else-if="state.mode === 'shuffle'">🔀</span>
          <span v-else>🔁</span>
        </button>
        <button class="pbtn" @click="prev" title="上一首">⏮</button>
        <button class="pbtn main" @click="toggle" :title="state.playing ? '暂停' : '播放'">
          <svg v-if="state.loading" class="spin" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.5" stroke-dasharray="40 20"/></svg>
          <svg v-else-if="state.playing" viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>
          <svg v-else viewBox="0 0 24 24"><path d="M7 4v16l13-8z"/></svg>
        </button>
        <button class="pbtn" @click="next" title="下一首">⏭</button>
        <button class="pbtn" @click="goLyric" title="歌词">词</button>
      </div>
      <div class="pb-progress">
        <span class="t">{{ fmt(state.position) }}</span>
        <div class="bar" ref="barEl" @pointerdown="onDown" @pointermove="onMove" @pointerup="onUp" @pointercancel="onUp">
          <div class="fill" :style="{ width: percent + '%' }"><span class="knob"></span></div>
        </div>
        <span class="t">{{ fmt(state.duration) }}</span>
      </div>
    </div>

    <!-- 右：音质 / 音量 / 沉浸 -->
    <div class="pb-right">
      <div class="quality">
        <button v-for="q in qualities" :key="q.v" class="qbtn" :class="{ on: state.quality === q.v }" @click="setQuality(q.v)">{{ q.label }}</button>
      </div>
      <div class="vol">
        <span class="vic">🔊</span>
        <input type="range" min="0" max="1" step="0.01" :value="state.volume" @input="onVol" />
      </div>
      <button class="immersive" @click="goImmersive" title="沉浸模式（SMTC 监听）">沉浸</button>
    </div>

    <div v-if="state.error" class="pb-error">{{ state.error }}</div>
  </div>
</template>

<script setup>
const { state, toggle, next, prev, seek, setQuality, cycleMode, setVolume } = usePlayer()
const router = useRouter()
const cur = computed(() => state.current)

const qualities = [
  { v: '128k', label: '标准' },
  { v: '320k', label: 'HQ' },
  { v: 'flac', label: '无损' },
]
const modeLabel = computed(() => ({ list: '列表循环', single: '单曲循环', shuffle: '随机播放' }[state.mode]))

const percent = computed(() => state.duration ? Math.min(100, (state.position / state.duration) * 100) : 0)

const barEl = ref(null)
let dragging = false
function frac(e) {
  const r = barEl.value.getBoundingClientRect()
  return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width))
}
function onDown(e) { if (!state.duration) return; dragging = true; seek(frac(e) * state.duration); try { e.currentTarget.setPointerCapture(e.pointerId) } catch {} }
function onMove(e) { if (dragging) seek(frac(e) * state.duration) }
function onUp() { dragging = false }
function onVol(e) { setVolume(parseFloat(e.target.value)) }

const fmt = (ms) => {
  if (!ms || ms < 0) return '0:00'
  const s = Math.floor(ms / 1000)
  return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`
}
function goImmersive() { router.push('/immersive') }
function goLyric() { if (cur.value) router.push('/lyric') }
</script>

<style scoped>
.playerbar {
  grid-area: player;
  background: var(--bg-elev);
  border-top: 1px solid var(--border);
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 16px;
  padding: 0 20px;
  position: relative;
}
.pb-now { display: flex; align-items: center; gap: 12px; min-width: 0; }
.pb-cover {
  width: 50px; height: 50px; border-radius: var(--radius-sm); overflow: hidden;
  background: var(--bg-card); flex-shrink: 0; cursor: pointer;
}
.pb-cover img { width: 100%; height: 100%; object-fit: cover; }
.pb-cover-empty { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; color: var(--text-3); font-size: 22px; }
.pb-meta { min-width: 0; }
.pb-title { font-size: 14px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; cursor: pointer; }
.pb-title.dim { color: var(--text-2); cursor: default; }
.pb-title:hover:not(.dim) { color: var(--accent); }
.pb-artist { font-size: 12px; color: var(--text-2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 2px; }
.pb-like { flex-shrink: 0; margin-left: 4px; }

.pb-center { display: flex; flex-direction: column; align-items: center; gap: 6px; width: min(46vw, 540px); }
.pb-controls { display: flex; align-items: center; gap: 14px; }
.pbtn {
  width: 34px; height: 34px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  color: var(--text-2); font-size: 15px; transition: color 0.15s, background 0.15s;
}
.pbtn:hover { color: var(--text); background: var(--bg-hover); }
.pbtn.on { color: var(--accent); }
.pbtn.main {
  width: 40px; height: 40px; background: var(--accent); color: #fff;
}
.pbtn.main:hover { background: var(--accent); filter: brightness(1.08); }
.pbtn.main svg { width: 20px; height: 20px; fill: currentColor; }
.spin { animation: spin 0.8s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }

.pb-progress { display: flex; align-items: center; gap: 10px; width: 100%; }
.pb-progress .t { font-size: 11px; color: var(--text-3); font-variant-numeric: tabular-nums; min-width: 34px; text-align: center; }
.bar { flex: 1; height: 14px; display: flex; align-items: center; cursor: pointer; touch-action: none; }
.bar::before { content: ''; position: absolute; }
.bar { position: relative; }
.bar > .fill { height: 4px; border-radius: 4px; background: var(--accent); position: relative; }
.bar { background: linear-gradient(var(--border), var(--border)) center/100% 4px no-repeat; }
.knob { position: absolute; right: -5px; top: 50%; width: 10px; height: 10px; border-radius: 50%; background: #fff; transform: translateY(-50%); box-shadow: 0 1px 4px rgba(0,0,0,0.4); opacity: 0; transition: opacity 0.15s; }
.bar:hover .knob { opacity: 1; }

.pb-right { display: flex; align-items: center; justify-content: flex-end; gap: 14px; }
.quality { display: flex; gap: 2px; background: var(--bg-card); border-radius: var(--radius-sm); padding: 3px; }
.qbtn { font-size: 11px; padding: 4px 9px; border-radius: 7px; color: var(--text-2); transition: all 0.15s; }
.qbtn.on { background: var(--accent); color: #fff; font-weight: 600; }
.vol { display: flex; align-items: center; gap: 6px; }
.vic { font-size: 13px; }
.vol input { width: 70px; accent-color: var(--accent); }
.immersive {
  font-size: 12px; padding: 7px 13px; border-radius: var(--radius-sm);
  background: var(--bg-card); color: var(--text-2); font-weight: 500; transition: all 0.15s;
}
.immersive:hover { background: var(--bg-hover); color: var(--text); }

.pb-error {
  position: absolute; top: -34px; left: 50%; transform: translateX(-50%);
  background: var(--accent); color: #fff; font-size: 12px; padding: 6px 14px; border-radius: 20px; white-space: nowrap;
  box-shadow: 0 4px 16px rgba(0,0,0,0.3);
}
@media (max-width: 900px) {
  .pb-right .vol, .pb-right .quality { display: none; }
}
</style>
