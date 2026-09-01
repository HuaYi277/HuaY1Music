<template>
  <div class="detail">
    <SearchBar />
    <div class="body">
      <div v-if="loading" class="state">加载中…</div>
      <template v-else-if="data">
        <DetailHero
          kind="歌单"
          :title="data.name"
          :subtitle="data.creator"
          :meta="`${data.songs.length} 首${local ? ' · 本地歌单' : ''}`"
          :desc="data.desc"
          :cover="data.cover"
          @play="playAll"
          @shuffle="shuffle"
        >
          <template #actions>
            <button v-if="local" class="op danger" @click="removePlaylist" title="删除歌单">🗑</button>
          </template>
        </DetailHero>
        <SongList :songs="data.songs" :empty-text="local ? '歌单还是空的，去搜索里把歌加进来' : '歌单为空'" />
      </template>
      <div v-else class="state">歌单加载失败</div>
    </div>
  </div>
</template>

<script setup>
const route = useRoute()
const router = useRouter()
const { playList } = usePlayer()
const { getPlaylist, deletePlaylist } = useLibrary()

const data = ref(null)
const loading = ref(true)
const local = computed(() => String(route.params.id).startsWith('pl_'))

async function load() {
  loading.value = true
  const id = String(route.params.id)
  if (id.startsWith('pl_')) {
    const pl = getPlaylist(id)
    data.value = pl ? { name: pl.name, creator: '我创建的', desc: '', cover: pl.cover, songs: pl.songs } : null
  } else if (id.startsWith('top_')) {
    try {
      const r = await $fetch('/api/toplist', { query: { id: id.slice(4) } })
      data.value = r?.songs?.length ? { name: r.name || '热门榜单', creator: 'QQ音乐榜单', desc: '', cover: r.cover || (r.songs[0]?.cover || ''), songs: r.songs } : null
    } catch { data.value = null }
  } else {
    try {
      const r = await $fetch('/api/playlist', { query: { id } })
      data.value = r?.playlist || null
    } catch { data.value = null }
  }
  loading.value = false
}
function playAll() { if (data.value?.songs.length) playList(data.value.songs, 0) }
function shuffle() { if (data.value?.songs.length) playList(data.value.songs, Math.floor(Math.random() * data.value.songs.length)) }
function removePlaylist() {
  deletePlaylist(String(route.params.id))
  router.push('/library')
}
onMounted(load)
watch(() => route.params.id, load)
</script>

<style scoped>
.body { padding-bottom: 40px; }
.state { text-align: center; color: var(--text-3); padding: 80px 0; }
.op.danger:hover { color: #f87171; }
.op { width: 42px; height: 42px; border-radius: 50%; background: var(--bg-hover); color: var(--text-2); font-size: 15px; }
</style>
