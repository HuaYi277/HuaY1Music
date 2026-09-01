<template>
  <div class="discover">
    <SearchBar />
    <div class="page-body">
      <section class="block">
        <div class="block-head"><h2>榜单广场</h2><span class="sub">实时热门榜单</span></div>
        <div v-if="loading" class="state">加载中…</div>
        <div v-else class="grid">
          <div v-for="c in cards" :key="c.id" class="top-card" @click="goTop(c)">
            <div class="tc-art">
              <img v-if="c.cover" :src="c.cover" alt="" loading="lazy" />
              <div v-else class="tc-empty">♪</div>
              <button class="tc-play" @click.stop="playTop(c)">▶</button>
            </div>
            <div class="tc-body">
              <div class="tc-name">{{ c.name }}</div>
              <ol class="tc-songs">
                <li v-for="(s, i) in c.topSongs" :key="i">{{ s }}</li>
              </ol>
            </div>
          </div>
        </div>
      </section>

      <section class="block">
        <div class="block-head"><h2>新歌速递</h2><NuxtLink to="/?top=27" class="more">查看全部</NuxtLink></div>
        <div class="cards">
          <div v-for="(s, i) in newSongs" :key="i" class="card" @click="playOne(newSongs, i)">
            <div class="card-art"><img v-if="s.cover" :src="s.cover" alt="" loading="lazy" /><div v-else class="ce">♪</div><button class="cp">▶</button></div>
            <div class="card-name">{{ s.name }}</div>
            <div class="card-sub">{{ s.artist }}</div>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
const router = useRouter()
const { playList, playNow } = usePlayer()
const cards = ref([])
const newSongs = ref([])
const loading = ref(true)

function goTop(c) { router.push(`/playlist/top_${c.id}`) }
async function playTop(c) {
  try {
    const r = await $fetch('/api/toplist', { query: { id: c.id } })
    if (r?.songs?.length) playList(r.songs, 0)
  } catch { /* ignore */ }
}
function playOne(list, i) { playList(list, i) }

onMounted(async () => {
  try {
    const r = await $fetch('/api/toplist', { query: { mode: 'list' } })
    cards.value = r?.cards || []
  } catch { /* ignore */ }
  loading.value = false
  try {
    const n = await $fetch('/api/toplist', { query: { id: 27 } }) // 新歌榜
    newSongs.value = (n?.songs || []).slice(0, 12)
  } catch { /* ignore */ }
})
</script>

<style scoped>
.page-body { padding: 8px 28px 40px; }
.block { margin-bottom: 34px; }
.block-head { display: flex; align-items: baseline; gap: 12px; margin-bottom: 16px; }
.block-head h2 { font-size: 20px; font-weight: 700; }
.block-head .sub { font-size: 13px; color: var(--text-3); }
.more { font-size: 13px; color: var(--text-2); margin-left: auto; }
.more:hover { color: var(--accent); }
.state { color: var(--text-3); padding: 40px 0; text-align: center; }

.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 18px; }
.top-card { display: flex; gap: 14px; background: var(--bg-card); border-radius: var(--radius-lg); padding: 14px; cursor: pointer; transition: background 0.15s; }
.top-card:hover { background: var(--bg-hover); }
.tc-art { position: relative; width: 92px; height: 92px; border-radius: var(--radius-md); overflow: hidden; flex-shrink: 0; background: var(--bg-hover); }
.tc-art img { width: 100%; height: 100%; object-fit: cover; }
.tc-empty { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; color: var(--text-3); }
.tc-play { position: absolute; right: 6px; bottom: 6px; width: 30px; height: 30px; border-radius: 50%; background: var(--accent); color: #fff; font-size: 11px; opacity: 0; transition: opacity 0.15s; }
.top-card:hover .tc-play { opacity: 1; }
.tc-body { min-width: 0; flex: 1; }
.tc-name { font-size: 15px; font-weight: 700; margin-bottom: 6px; }
.tc-songs { list-style: decimal inside; padding: 0; margin: 0; }
.tc-songs li { font-size: 12px; color: var(--text-2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; line-height: 1.7; }

.cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 18px; }
.card { cursor: pointer; }
.card-art { position: relative; aspect-ratio: 1; border-radius: var(--radius-md); overflow: hidden; background: var(--bg-card); margin-bottom: 9px; }
.card-art img { width: 100%; height: 100%; object-fit: cover; }
.ce { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; color: var(--text-3); font-size: 30px; }
.cp { position: absolute; right: 10px; bottom: 10px; width: 36px; height: 36px; border-radius: 50%; background: var(--accent); color: #fff; opacity: 0; transform: translateY(8px); transition: all 0.18s; }
.card:hover .cp { opacity: 1; transform: translateY(0); }
.card-name { font-size: 14px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.card-sub { font-size: 12px; color: var(--text-2); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
</style>
