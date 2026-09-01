<template>
  <div class="search-page">
    <SearchBar />
    <div class="page-body">
      <div class="head">
        <h1>搜索“{{ kw }}”</h1>
      </div>

      <div class="tabs">
        <button v-for="t in tabs" :key="t.v" class="tab" :class="{ on: tab === t.v }" @click="tab = t.v">{{ t.label }}</button>
        <select v-if="tab === 'song'" v-model="platform" class="plat-sel" @change="runSongs">
          <option value="tx">QQ音乐</option>
          <option value="kw">酷我</option>
          <option value="kg">酷狗</option>
          <option value="wy">网易云</option>
        </select>
      </div>

      <!-- 单曲 -->
      <div v-show="tab === 'song'">
        <div v-if="loadingSong" class="state">搜索中…</div>
        <template v-else>
          <div v-if="platform === 'wy'" class="warn">⚠ 网易云音源播放暂不可用，可搜索/看歌词；播放请切到 QQ / 酷我 / 酷狗</div>
          <SongList :songs="songs" empty-text="没有找到相关单曲" />
        </template>
      </div>

      <!-- 专辑 -->
      <div v-show="tab === 'album'" class="grid">
        <div v-if="loadingAlbum" class="state">搜索中…</div>
        <div v-for="a in albums" :key="a.mid" class="card" @click="goAlbum(a)">
          <div class="card-art"><img v-if="a.cover" :src="a.cover" alt="" /><div v-else class="ce">♪</div></div>
          <div class="card-name">{{ a.name }}</div>
          <div class="card-sub">{{ a.singer }}</div>
        </div>
        <div v-if="!loadingAlbum && !albums.length" class="state">没有找到相关专辑</div>
      </div>

      <!-- 歌手 -->
      <div v-show="tab === 'singer'" class="grid singers">
        <div v-if="loadingSinger" class="state">搜索中…</div>
        <div v-for="s in singers" :key="s.mid" class="card" @click="goArtist(s)">
          <div class="card-art round"><img v-if="s.cover" :src="s.cover" alt="" /><div v-else class="ce">☺</div></div>
          <div class="card-name center">{{ s.name }}</div>
          <div class="card-sub center">{{ s.songNum }} 首</div>
        </div>
        <div v-if="!loadingSinger && !singers.length" class="state">没有找到相关歌手</div>
      </div>
    </div>
  </div>
</template>

<script setup>
const route = useRoute()
const router = useRouter()

const kw = ref(String(route.query.kw || ''))
const platform = ref(String(route.query.platform || 'tx'))
const tab = ref('song')

const tabs = [{ v: 'song', label: '单曲' }, { v: 'album', label: '专辑' }, { v: 'singer', label: '歌手' }]

const songs = ref([]); const albums = ref([]); const singers = ref([])
const loadingSong = ref(false); const loadingAlbum = ref(false); const loadingSinger = ref(false)
const loadedAlbum = ref(false); const loadedSinger = ref(false)

async function runSongs() {
  if (!kw.value.trim()) return
  loadingSong.value = true; songs.value = []
  try { songs.value = (await $fetch('/api/search', { query: { kw: kw.value, platform: platform.value, limit: 40 } }))?.songs || [] } catch { songs.value = [] }
  loadingSong.value = false
}
async function runAlbums() {
  loadingAlbum.value = true
  try { albums.value = (await $fetch('/api/search', { query: { kw: kw.value, type: 'album' } }))?.albums || [] } catch { albums.value = [] }
  loadingAlbum.value = false; loadedAlbum.value = true
}
async function runSingers() {
  loadingSinger.value = true
  try { singers.value = (await $fetch('/api/search', { query: { kw: kw.value, type: 'singer' } }))?.singers || [] } catch { singers.value = [] }
  loadingSinger.value = false; loadedSinger.value = true
}

watch(tab, (t) => {
  if (t === 'album' && !loadedAlbum.value) runAlbums()
  if (t === 'singer' && !loadedSinger.value) runSingers()
})
function goAlbum(a) { router.push(`/album/${a.mid}`) }
function goArtist(s) { router.push({ path: `/artist/${s.mid}`, query: { name: s.name, cover: s.cover } }) }

function reset() {
  kw.value = String(route.query.kw || '')
  platform.value = String(route.query.platform || 'tx')
  loadedAlbum.value = false; loadedSinger.value = false
  albums.value = []; singers.value = []
  runSongs()
  if (tab.value === 'album') runAlbums()
  if (tab.value === 'singer') runSingers()
}
watch(() => route.query, reset)
onMounted(runSongs)
</script>

<style scoped>
.page-body { padding: 8px 28px 40px; }
.head { margin-bottom: 14px; }
.head h1 { font-size: 24px; font-weight: 700; }
.tabs { display: flex; align-items: center; gap: 8px; margin-bottom: 18px; border-bottom: 1px solid var(--border); padding-bottom: 0; }
.tab { font-size: 14px; padding: 8px 4px; margin-right: 14px; color: var(--text-2); border-bottom: 2px solid transparent; border-radius: 0; transition: color 0.15s, border-color 0.15s; }
.tab.on { color: var(--text); border-bottom-color: var(--accent); font-weight: 600; }
.plat-sel { margin-left: auto; background: var(--bg-card); border: none; color: var(--text-2); font-size: 12px; border-radius: 12px; padding: 6px 10px; }
.state { text-align: center; color: var(--text-3); padding: 60px 0; grid-column: 1 / -1; }
.warn { font-size: 13px; color: var(--accent); background: color-mix(in srgb, var(--accent) 12%, transparent); border-radius: var(--radius-sm); padding: 10px 14px; margin-bottom: 14px; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 20px; }
.card { cursor: pointer; }
.card-art { aspect-ratio: 1; border-radius: var(--radius-md); overflow: hidden; background: var(--bg-card); margin-bottom: 9px; }
.card-art.round { border-radius: 50%; }
.card-art img { width: 100%; height: 100%; object-fit: cover; }
.ce { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; color: var(--text-3); font-size: 30px; }
.card-name { font-size: 14px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.card-sub { font-size: 12px; color: var(--text-2); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.center { text-align: center; }
</style>
