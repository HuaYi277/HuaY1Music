<template>
  <div class="lyric-panel" ref="box">
    <div class="inner" :style="{ transform: `translateY(${offset}px)` }">
      <template v-if="lines.length">
        <p
          v-for="(l, i) in lines"
          :key="i"
          ref="lineEls"
          class="line"
          :class="{ active: i === active }"
          @click="$emit('seek', l.time)"
        >{{ l.text }}</p>
      </template>
      <p v-else class="line placeholder">{{ state.current ? '正在匹配歌词…' : '暂无播放' }}</p>
    </div>
  </div>
</template>

<script setup>
const { state } = usePlayer()
defineEmits(['seek'])

const box = ref(null)
const lineEls = ref([])
const offset = ref(0)

const lines = computed(() => parseLrc(state.lrc))
const active = computed(() => {
  if (!lines.value.length) return -1
  const t = state.position
  let idx = 0
  for (let i = 0; i < lines.value.length; i++) {
    if (lines.value[i].time <= t) idx = i
    else break
  }
  return idx
})

watch(active, (i) => {
  if (i < 0 || !box.value || !lineEls.value[i]) return
  const bh = box.value.clientHeight
  const el = lineEls.value[i]
  offset.value = bh / 2 - el.offsetTop - el.clientHeight / 2
})
watch(() => state.lrc, () => { offset.value = 0 })

function parseLrc(raw) {
  if (!raw) return []
  const out = []
  const re = /\[(\d{1,2}):(\d{2})(?:[.:](\d{2,3}))?\]/g
  for (const line of raw.split('\n')) {
    const text = line.replace(re, '').trim()
    re.lastIndex = 0
    let m
    const stamps = []
    while ((m = re.exec(line)) !== null) {
      const frac = m[3] ? (m[3].length === 2 ? +m[3] * 10 : +m[3]) : 0
      stamps.push(+m[1] * 60000 + +m[2] * 1000 + frac)
    }
    if (stamps.length && text) for (const t of stamps) out.push({ time: t, text })
  }
  return out.sort((a, b) => a.time - b.time)
}
</script>

<style scoped>
.lyric-panel {
  height: 100%; position: relative; overflow: hidden;
  -webkit-mask-image: linear-gradient(transparent, #000 18%, #000 82%, transparent);
  mask-image: linear-gradient(transparent, #000 18%, #000 82%, transparent);
}
.inner { position: absolute; top: 0; left: 0; right: 0; padding: 0 8%; transition: transform 0.5s cubic-bezier(0.22,1,0.36,1); }
.line {
  font-size: clamp(18px, 2vw, 26px); font-weight: 600; line-height: 1.4;
  margin: 0.7em 0; color: var(--text-3);
  transition: color 0.4s, transform 0.4s, filter 0.4s;
  cursor: pointer; filter: blur(0.4px); transform-origin: left center;
}
.line:hover { color: var(--text-2); }
.line.active { color: var(--text); filter: blur(0); transform: scale(1.05); }
.line.placeholder { color: var(--text-3); font-weight: 500; }
</style>
