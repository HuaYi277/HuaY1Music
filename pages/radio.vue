<template>
  <div class="radio">
    <SearchBar />
    <div class="page-body">
      <h1>电台</h1>
      <p class="lead">选一个场景，随机播放该风格的热门曲目</p>
      <div class="grid">
        <div
          v-for="st in stations"
          :key="st.topid"
          class="station"
          :style="{ background: st.bg }"
          @click="playStation(st)"
        >
          <div class="st-icon">{{ st.icon }}</div>
          <div class="st-name">{{ st.name }}</div>
          <div class="st-desc">{{ st.desc }}</div>
          <button class="st-play">{{ loadingId === st.topid ? '…' : '▶' }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
const { state, playList } = usePlayer()
const loadingId = ref(0)

const stations = [
  { topid: 26, name: '热歌电台', desc: '当下最火', icon: '🔥', bg: 'linear-gradient(135deg,#ff6b6b,#ee5a9b)' },
  { topid: 3, name: '欧美电台', desc: '欧美流行', icon: '🌍', bg: 'linear-gradient(135deg,#667eea,#764ba2)' },
  { topid: 5, name: '华语电台', desc: '内地金曲', icon: '🀄', bg: 'linear-gradient(135deg,#f093fb,#f5576c)' },
  { topid: 6, name: '港台电台', desc: '粤语经典', icon: '🎏', bg: 'linear-gradient(135deg,#4facfe,#00f2fe)' },
  { topid: 16, name: '韩流电台', desc: 'K-POP', icon: '💜', bg: 'linear-gradient(135deg,#a18cd1,#fbc2eb)' },
  { topid: 17, name: '日语电台', desc: 'J-POP', icon: '🌸', bg: 'linear-gradient(135deg,#ffecd2,#fcb69f)' },
  { topid: 62, name: '飙升电台', desc: '黑马新曲', icon: '🚀', bg: 'linear-gradient(135deg,#30cfd0,#330867)' },
  { topid: 28, name: '网络电台', desc: '网络热单', icon: '🎧', bg: 'linear-gradient(135deg,#f6d365,#fda085)' },
]

async function playStation(st) {
  loadingId.value = st.topid
  try {
    const r = await $fetch('/api/toplist', { query: { id: st.topid } })
    const songs = (r?.songs || []).slice()
    if (songs.length) {
      // 洗牌成电台流（Fisher–Yates）
      for (let i = songs.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        ;[songs[i], songs[j]] = [songs[j], songs[i]]
      }
      playList(songs, 0)
      state.mode = 'shuffle'
    }
  } catch { /* ignore */ }
  loadingId.value = 0
}
</script>

<style scoped>
.page-body { padding: 8px 28px 40px; }
.page-body h1 { font-size: 24px; font-weight: 700; }
.lead { color: var(--text-2); font-size: 14px; margin: 6px 0 22px; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 18px; }
.station { position: relative; border-radius: var(--radius-lg); padding: 22px; min-height: 150px; cursor: pointer; color: #fff; overflow: hidden; transition: transform 0.18s; }
.station:hover { transform: translateY(-4px); }
.st-icon { font-size: 34px; }
.st-name { font-size: 19px; font-weight: 800; margin-top: 12px; }
.st-desc { font-size: 13px; opacity: 0.85; margin-top: 4px; }
.st-play { position: absolute; right: 16px; bottom: 16px; width: 42px; height: 42px; border-radius: 50%; background: rgba(255,255,255,0.25); backdrop-filter: blur(6px); color: #fff; font-size: 15px; }
.station:hover .st-play { background: rgba(255,255,255,0.4); }
</style>
