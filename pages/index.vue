<template>
  <div class="home">
    <SearchBar />
    <div class="page-body">
      <!-- 顶部推荐大图 -->
      <section class="hero">
        <div class="hero-art">
          <img v-if="heroSong && heroSong.cover" :src="heroSong.cover" alt="" />
          <div v-else class="hero-art-empty">♪</div>
        </div>
        <div class="hero-info">
          <span class="tag">专辑推荐</span>
          <h1>{{ heroSong ? heroSong.name : 'Midnight Drive' }}</h1>
          <p class="sub">{{ heroSong ? heroSong.artist : 'Synthwave Collection' }}</p>
          <p class="meta">{{ toplist.length }} 首歌曲 · 热门榜单</p>
          <div class="hero-actions">
            <button class="play-all" @click="playAll">▶ 播放全部</button>
            <button class="icon-btn">♥</button>
            <button class="icon-btn">⋯</button>
          </div>
        </div>
        <div class="daily">
          <div class="daily-title">每日推荐</div>
          <div class="daily-sub">根据你的音乐口味</div>
          <div class="daily-card" v-for="(s, i) in dailyCards" :key="i" @click="playOne(s)">
            <img v-if="s.cover" :src="s.cover" alt="" />
            <div v-else class="dc-empty">♪</div>
            <div>
              <div class="dc-name">{{ s.name }}</div>
              <div class="dc-sub">{{ s.artist }}</div>
            </div>
          </div>
        </div>
      </section>

      <!-- 最近播放 -->
      <section class="block">
        <div class="block-head">
          <h2>最近播放</h2>
        </div>
        <div class="cards">
          <div v-for="(s, i) in recent" :key="i" class="card" @click="playOne(s)">
            <div class="card-art">
              <img v-if="s.cover" :src="s.cover" alt="" />
              <div v-else class="card-empty">♪</div>
              <button class="card-play">▶</button>
            </div>
            <div class="card-name">{{ s.name }}</div>
            <div class="card-sub">{{ s.artist }}</div>
          </div>
        </div>
      </section>

      <!-- 热门榜单 -->
      <section class="block">
        <div class="block-head"><h2>热门榜单</h2></div>
        <SongList :songs="toplist" empty-text="榜单加载中…" />
      </section>
    </div>
  </div>
</template>

<script setup>
const { playList, playNow } = usePlayer()
const toplist = ref([])

const heroSong = computed(() => toplist.value[0] || null)
const dailyCards = computed(() => toplist.value.slice(1, 3))
const recent = computed(() => toplist.value.slice(3, 9))

function playAll() { if (toplist.value.length) playList(toplist.value, 0) }
function playOne(s) { playNow(s) }

onMounted(async () => {
  try {
    const r = await $fetch('/api/toplist')
    toplist.value = (r?.songs || []).slice(0, 50)
  } catch { /* ignore */ }
})
</script>

<style scoped>
.home { min-height: 100%; }
.page-body { padding: 8px 28px 40px; }

.hero { display: grid; grid-template-columns: 1fr 280px; gap: 24px; margin-bottom: 36px; }
.hero { grid-template-areas: "main daily"; }
.hero-art { display: none; }
.hero { position: relative; }
.hero-info {
  grid-area: main;
  display: flex; flex-direction: column; justify-content: center;
  background: linear-gradient(120deg, color-mix(in srgb, var(--accent) 22%, var(--bg-card)), var(--bg-card));
  border-radius: var(--radius-lg); padding: 36px;
  min-height: 240px; position: relative; overflow: hidden;
}
.hero-info .tag { font-size: 12px; color: var(--text-2); }
.hero-info h1 { font-size: 34px; font-weight: 800; font-style: italic; margin: 8px 0 4px; letter-spacing: -0.02em; }
.hero-info .sub { color: var(--text-2); font-size: 15px; }
.hero-info .meta { color: var(--text-3); font-size: 13px; margin-top: 6px; }
.hero-actions { display: flex; align-items: center; gap: 12px; margin-top: 22px; }
.play-all { background: var(--accent); color: #fff; font-size: 14px; font-weight: 600; padding: 10px 22px; border-radius: 22px; transition: filter 0.15s; }
.play-all:hover { filter: brightness(1.1); }
.icon-btn { width: 40px; height: 40px; border-radius: 50%; background: var(--bg-hover); color: var(--text-2); font-size: 16px; }
.icon-btn:hover { color: var(--text); }

.daily { grid-area: daily; background: var(--bg-card); border-radius: var(--radius-lg); padding: 18px; }
.daily-title { font-size: 15px; font-weight: 700; }
.daily-sub { font-size: 12px; color: var(--text-3); margin: 2px 0 14px; }
.daily-card { display: flex; align-items: center; gap: 10px; padding: 8px; border-radius: var(--radius-sm); cursor: pointer; transition: background 0.12s; }
.daily-card:hover { background: var(--bg-hover); }
.daily-card img, .dc-empty { width: 44px; height: 44px; border-radius: 8px; object-fit: cover; flex-shrink: 0; }
.dc-empty { background: var(--bg-hover); display: flex; align-items: center; justify-content: center; color: var(--text-3); }
.dc-name { font-size: 13px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 150px; }
.dc-sub { font-size: 11px; color: var(--text-3); }

.block { margin-bottom: 32px; }
.block-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; }
.block-head h2 { font-size: 19px; font-weight: 700; }
.cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 18px; }
.card { cursor: pointer; }
.card-art { position: relative; aspect-ratio: 1; border-radius: var(--radius-md); overflow: hidden; background: var(--bg-card); margin-bottom: 9px; }
.card-art img { width: 100%; height: 100%; object-fit: cover; }
.card-empty { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; color: var(--text-3); font-size: 30px; }
.card-play {
  position: absolute; right: 10px; bottom: 10px;
  width: 38px; height: 38px; border-radius: 50%; background: var(--accent); color: #fff; font-size: 13px;
  opacity: 0; transform: translateY(8px); transition: all 0.18s;
  box-shadow: 0 6px 18px rgba(0,0,0,0.35);
}
.card:hover .card-play { opacity: 1; transform: translateY(0); }
.card-name { font-size: 14px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.card-sub { font-size: 12px; color: var(--text-2); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

@media (max-width: 900px) {
  .hero { grid-template-columns: 1fr; grid-template-areas: "main" "daily"; }
}
</style>
